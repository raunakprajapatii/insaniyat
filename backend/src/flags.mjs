import { GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const fail = (status, code, message) => reply(status, { error: { code, message } });

export async function handleFlag(db, table, event, actor) {
  if (event.routeKey !== 'POST /cases/{id}/flag') return null;
  const id = event.pathParameters?.id;
  let body;
  try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); }
  catch { return fail(400, 'VALIDATION_ERROR', 'Enter a reason for review.'); }
  if (!UUID.test(id ?? '') || !body || Array.isArray(body) || typeof body !== 'object' ||
    Object.keys(body).some(key => !['reason', 'expectedVersion'].includes(key)) ||
    typeof body.reason !== 'string' || !body.reason.trim() || body.reason.trim().length > 300 ||
    !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1) return fail(400, 'VALIDATION_ERROR', 'Enter a reason of up to 300 characters and the current request version.');
  const { Item: current } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'META' }, ConsistentRead: true }));
  if (!current) return fail(404, 'NOT_FOUND', 'Request not found.');
  if (current.category !== 'animals') return fail(400, 'NOT_ANIMAL', 'Only animal requests can be flagged here.');
  if (current.state !== 'open' || current.version !== body.expectedVersion) return fail(409, 'VERSION_CONFLICT', 'This request changed or is no longer open. Reload and try again.');
  const now = new Date().toISOString();
  const next = { ...current, state: 'review', version: current.version + 1, updatedAt: now,
    flag: { reason: body.reason.trim(), flaggedAt: now }, gsi1pk: 'REVIEW#Bhopal', gsi1sk: `CASE#${now}#${id}` };
  try {
    await db.send(new TransactWriteCommand({ TransactItems: [
      { Put: { TableName: table, Item: next, ConditionExpression: '#version = :version AND #state = :open', ExpressionAttributeNames: { '#version': 'version', '#state': 'state' }, ExpressionAttributeValues: { ':version': current.version, ':open': 'open' } } },
      { Put: { TableName: table, Item: { pk: `CASE#${id}`, sk: `EVENT#${now}#${actor}`, action: 'flagged', actorId: actor, at: now, reason: body.reason.trim() }, ConditionExpression: 'attribute_not_exists(pk)' } },
      { Delete: { TableName: table, Key: { pk: `ALERT#${id}`, sk: 'META' } } },
    ] }));
  } catch { return fail(409, 'VERSION_CONFLICT', 'This request changed. Reload and try again.'); }
  return reply(200, { case: { id, state: 'review', version: next.version } });
}
