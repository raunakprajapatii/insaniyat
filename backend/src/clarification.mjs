import { GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const fail = (status, code, message) => reply(status, { error: { code, message } });

export async function handleClarification(db, table, event, actor) {
  if (event.routeKey !== 'POST /cases/{id}/clarification') return null;
  const id = event.pathParameters?.id;
  let body;
  try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); }
  catch { return fail(400, 'VALIDATION_ERROR', 'Enter your clarification.'); }
  if (!UUID.test(id ?? '') || !body || Array.isArray(body) || typeof body !== 'object' ||
    Object.keys(body).some(key => !['response', 'consentToShare', 'expectedVersion'].includes(key)) ||
    typeof body.response !== 'string' || !body.response.trim() || body.response.trim().length > 1000 ||
    !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1 ||
    (body.consentToShare !== undefined && typeof body.consentToShare !== 'boolean')) return fail(400, 'VALIDATION_ERROR', 'Enter a response of up to 1000 characters and the current request version.');
  const { Item: current } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'META' }, ConsistentRead: true }));
  if (!current) return fail(404, 'NOT_FOUND', 'Request not found.');
  if (current.reporterId !== actor) return fail(403, 'FORBIDDEN', 'Only the reporter can answer this question.');
  if (current.version !== body.expectedVersion || current.state !== 'review' || current.clarification?.status !== 'awaiting_reporter') return fail(409, 'VERSION_CONFLICT', 'This request changed. Reload and try again.');
  if (current.category !== 'people' && body.consentToShare !== undefined) return fail(400, 'VALIDATION_ERROR', 'Sharing permission only applies to people requests.');
  const now = new Date().toISOString();
  const next = { ...current, version: current.version + 1, updatedAt: now, gsi1sk: `CASE#${now}#${id}`,
    clarification: { ...current.clarification, status: 'answered', response: body.response.trim(), answeredAt: now } };
  const writes = [
    { Put: { TableName: table, Item: next, ConditionExpression: '#version = :version AND #state = :review', ExpressionAttributeNames: { '#version': 'version', '#state': 'state' }, ExpressionAttributeValues: { ':version': current.version, ':review': 'review' } } },
    { Put: { TableName: table, Item: { pk: `CASE#${id}`, sk: `EVENT#${now}#${actor}`, action: 'clarification_reply', actorId: actor, at: now, reason: body.response.trim() }, ConditionExpression: 'attribute_not_exists(pk)' } },
  ];
  if (body.consentToShare !== undefined) writes.push({ Update: { TableName: table, Key: { pk: `CASE#${id}`, sk: 'PRIVATE' }, UpdateExpression: 'SET consentToShare = :consent', ConditionExpression: 'attribute_exists(pk)', ExpressionAttributeValues: { ':consent': body.consentToShare } } });
  try { await db.send(new TransactWriteCommand({ TransactItems: writes })); }
  catch { return fail(409, 'VERSION_CONFLICT', 'This request changed. Reload and try again.'); }
  return reply(200, { case: { id, state: 'review', version: next.version, clarificationStatus: 'answered' } });
}
