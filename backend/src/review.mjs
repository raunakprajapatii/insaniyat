import { GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const fail = (status, code, message) => reply(status, { error: { code, message } });

export async function handleReview(db, table, event, actor) {
  const capabilities = event.routeKey === 'GET /me/capabilities';
  const list = event.routeKey === 'GET /review/cases';
  const decide = event.routeKey === 'POST /cases/{id}/review';
  if (!capabilities && !list && !decide) return null;
  const { Item: grant } = await db.send(new GetCommand({ TableName: table, Key: { pk: `COORDINATOR#${actor}`, sk: 'GRANT' }, ConsistentRead: true }));
  if (capabilities) return reply(200, { coordinator: grant?.active === true });
  if (grant?.active !== true) return fail(403, 'FORBIDDEN', 'Coordinator access is required.');
  if (list) {
    const found = await db.send(new QueryCommand({ TableName: table, IndexName: 'CityFeed', KeyConditionExpression: 'gsi1pk = :city AND begins_with(gsi1sk, :case)', ExpressionAttributeValues: { ':city': 'REVIEW#Bhopal', ':case': 'CASE#' }, Limit: 30, ScanIndexForward: false }));
    return reply(200, { cases: (found.Items ?? []).filter(item => item.state === 'review').map(item => ({ id: item.id, category: item.category, need: item.need, locality: item.locality, landmark: item.landmark, createdAt: item.createdAt, version: item.version, clarificationStatus: item.clarification?.status ?? null, flagged: !!item.flag })) });
  }
  const id = event.pathParameters?.id;
  let body;
  try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); } catch { return fail(400, 'VALIDATION_ERROR', 'Provide a review decision.'); }
  if (!UUID.test(id ?? '') || !body || Array.isArray(body) || typeof body !== 'object' || Object.keys(body).some(key => !['decision', 'reason', 'expectedVersion'].includes(key)) || !['approve', 'clarify', 'withdraw', 'duplicate'].includes(body.decision) || !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1 || (body.reason !== undefined && (typeof body.reason !== 'string' || body.reason.length > 300)) || (body.decision !== 'approve' && !body.reason?.trim())) return fail(400, 'VALIDATION_ERROR', 'Provide a decision, current version and reason when required.');
  const { Item: current } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'META' }, ConsistentRead: true }));
  if (!current) return fail(404, 'NOT_FOUND', 'Request not found.');
  if (current.version !== body.expectedVersion || current.state !== 'review') return fail(409, 'VERSION_CONFLICT', 'This request changed. Reload and try again.');
  if (current.clarification?.status === 'awaiting_reporter') return fail(409, 'AWAITING_REPORTER', 'Wait for the reporter to answer before reviewing again.');
  const now = new Date().toISOString();
  const state = body.decision === 'approve' ? 'open' : ['withdraw', 'duplicate'].includes(body.decision) ? 'closed' : 'review';
  const next = { ...current, state, version: current.version + 1, updatedAt: now };
  if (body.decision === 'clarify') next.clarification = { status: 'awaiting_reporter', question: body.reason.trim(), askedAt: now };
  else delete next.clarification;
  if (body.decision !== 'clarify') delete next.flag;
  if (state === 'open') { next.gsi1pk = 'CITY#Bhopal'; next.gsi1sk = `CASE#${current.createdAt}#${id}`; }
  if (state === 'closed') { delete next.gsi1pk; delete next.gsi1sk; }
  const writes = [
    { Put: { TableName: table, Item: next, ConditionExpression: '#version = :version AND #state = :review', ExpressionAttributeNames: { '#version': 'version', '#state': 'state' }, ExpressionAttributeValues: { ':version': current.version, ':review': 'review' } } },
    { Put: { TableName: table, Item: { pk: `CASE#${id}`, sk: `EVENT#${now}#${actor}`, action: `review_${body.decision}`, actorId: actor, at: now, reason: body.reason?.trim() ?? null }, ConditionExpression: 'attribute_not_exists(pk)' } },
  ];
  if (state === 'open') writes.push({ Put: { TableName: table, Item: { pk: `ALERT#${id}`, sk: 'META', caseId: id, city: 'Bhopal', category: current.category, need: current.need, locality: current.locality, createdAt: now, gsi1pk: 'CITY#Bhopal', gsi1sk: `ALERT#${now}#${id}` }, ConditionExpression: 'attribute_not_exists(pk)' } });
  try { await db.send(new TransactWriteCommand({ TransactItems: writes })); }
  catch { return fail(409, 'VERSION_CONFLICT', 'This request changed. Reload and try again.'); }
  return reply(200, { case: { id, state, version: next.version } });
}
