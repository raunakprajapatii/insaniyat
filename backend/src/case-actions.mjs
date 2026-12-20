import { createHash } from 'node:crypto';
import { GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const response = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const fail = (statusCode, code, message) => response(statusCode, { error: { code, message } });
const validText = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= limit;
const active = (item, now) => item.state === 'claimed' && item.assigneeId && item.claimExpiresAt > now;
const view = item => ({ id: item.id, city: item.city, category: item.category, need: item.need, quantity: item.quantity, remaining: item.remaining ?? item.quantity, locality: item.locality, landmark: item.landmark, observedAt: item.observedAt, createdAt: item.createdAt, state: item.state === 'claimed' && !active(item, new Date().toISOString()) ? 'open' : item.state, version: item.version, claimExpiresAt: item.claimExpiresAt ?? null });
const key = id => ({ pk: `CASE#${id}`, sk: 'META' });
const assignmentKey = (actor, id) => ({ pk: `MEMBER#${actor}`, sk: `CASE#${id}` });

function parse(event) {
  try { return JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); }
  catch { return null; }
}

export async function handleCaseAction(db, table, event, actor, claimSeconds = 7200) {
  const route = event.routeKey;
  if (route === 'GET /me/commitments') {
    const found = await db.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :member AND begins_with(sk, :case)', ExpressionAttributeValues: { ':member': `MEMBER#${actor}`, ':case': 'CASE#' }, Limit: 50 }));
    const now = new Date().toISOString();
    const cases = [];
    for (const assignment of found.Items ?? []) {
      const { Item: item } = await db.send(new GetCommand({ TableName: table, Key: key(assignment.caseId), ConsistentRead: true }));
      if (item && active(item, now) && item.assigneeId === actor) cases.push({ ...view(item), claimedByYou: true });
    }
    const history = await db.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :member AND begins_with(sk, :past)', ExpressionAttributeValues: { ':member': `MEMBER#${actor}`, ':past': 'PAST#CASE#' }, Limit: 50 }));
    const pastCases = [];
    for (const record of history.Items ?? []) {
      if (cases.some(item => item.id === record.caseId)) continue;
      const { Item: item } = await db.send(new GetCommand({ TableName: table, Key: key(record.caseId), ConsistentRead: true }));
      if (item) pastCases.push({ ...view(item), commitmentStatus: record.status, commitmentAt: record.updatedAt });
    }
    return response(200, { cases, pastCases: pastCases.sort((a, b) => b.commitmentAt.localeCompare(a.commitmentAt)) });
  }
  if (route === 'GET /me/reports') {
    const found = await db.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :member AND begins_with(sk, :report)', ExpressionAttributeValues: { ':member': `MEMBER#${actor}`, ':report': 'REPORT#' }, Limit: 50 }));
    const cases = [];
    for (const report of found.Items ?? []) {
      const { Item: item } = await db.send(new GetCommand({ TableName: table, Key: key(report.caseId), ConsistentRead: true }));
      if (item?.reporterId === actor) cases.push({ ...view(item), isReporter: true, clarificationStatus: item.state === 'review' ? item.clarification?.status ?? null : null });
    }
    return response(200, { cases: cases.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
  }
  if (route !== 'GET /cases/{id}/directions' && !/^POST \/cases\/\{id\}\/(claim|release|outcome|decision)$/.test(route)) return null;
  const id = event.pathParameters?.id;
  if (!UUID.test(id ?? '')) return fail(400, 'VALIDATION_ERROR', 'Invalid request ID.');
  const now = new Date().toISOString();
  const { Item: current } = await db.send(new GetCommand({ TableName: table, Key: key(id), ConsistentRead: true }));
  if (!current || (current.state === 'review' && current.reporterId !== actor)) return fail(404, 'NOT_FOUND', 'Request not found.');
  if (route === 'GET /cases/{id}/directions') {
    if (current.reporterId !== actor && !(active(current, now) && current.assigneeId === actor)) return fail(403, 'FORBIDDEN', 'Private directions are available only to the reporter or current assignee.');
    const { Item: detail } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'PRIVATE' }, ConsistentRead: true }));
    return response(200, { preciseAddress: detail?.preciseAddress ?? null });
  }

  const body = parse(event);
  if (!body || Array.isArray(body) || typeof body !== 'object' || !UUID.test(body.mutationId ?? '') || !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1) return fail(400, 'VALIDATION_ERROR', 'Supply a mutation ID and the current request version.');
  const action = route.split('/').at(-1);
  const allowed = action === 'outcome' ? ['mutationId', 'expectedVersion', 'delivered', 'quantityDelivered'] : action === 'decision' ? ['mutationId', 'expectedVersion', 'decision', 'reason'] : ['mutationId', 'expectedVersion'];
  if (Object.keys(body).some(field => !allowed.includes(field))) return fail(400, 'VALIDATION_ERROR', 'Unexpected action fields.');
  if (action === 'outcome' && (!validText(body.delivered, 300) || !Number.isSafeInteger(body.quantityDelivered) || body.quantityDelivered < 1)) return fail(400, 'VALIDATION_ERROR', 'Enter what was delivered and a positive whole quantity.');
  if (action === 'decision' && (!['confirm', 'reopen'].includes(body.decision) || (body.reason !== undefined && (typeof body.reason !== 'string' || body.reason.length > 300)))) return fail(400, 'VALIDATION_ERROR', 'Choose confirm or reopen and a short reason.');

  const fingerprint = createHash('sha256').update(JSON.stringify({ action, body })).digest('hex');
  const mutationKey = { pk: `CASE#${id}`, sk: `MUTATION#${actor}#${body.mutationId}` };
  const { Item: prior } = await db.send(new GetCommand({ TableName: table, Key: mutationKey, ConsistentRead: true }));
  if (prior) return prior.fingerprint === fingerprint ? response(200, { case: prior.result, replayed: true }) : fail(409, 'MUTATION_CONFLICT', 'This action ID was used with different details.');
  if (body.expectedVersion !== current.version) return fail(409, 'VERSION_CONFLICT', 'The request changed. Reload it and try again.');

  const next = { ...current, version: current.version + 1, updatedAt: now };
  let eventAction = action;
  let eventDetails = {};
  const writes = [];
  if (action === 'claim') {
    if (current.reporterId === actor) return fail(403, 'OWN_REQUEST', 'You cannot claim your own request.');
    if (current.state !== 'open' && !(current.state === 'claimed' && !active(current, now))) return fail(409, 'NOT_OPEN', 'This request is not available to claim.');
    const { Item: member } = await db.send(new GetCommand({ TableName: table, Key: { pk: `MEMBER#${actor}`, sk: 'PROFILE' } }));
    if (!member?.displayName) return fail(403, 'PROFILE_REQUIRED', 'Save your profile before claiming.');
    next.state = 'claimed'; next.assigneeId = actor;
    next.claimExpiresAt = new Date(Date.now() + claimSeconds * 1000).toISOString();
    writes.push({ Put: { TableName: table, Item: { ...assignmentKey(actor, id), caseId: id, claimedAt: now, claimExpiresAt: next.claimExpiresAt }, ConditionExpression: 'attribute_not_exists(pk) OR claimExpiresAt <= :now', ExpressionAttributeValues: { ':now': now } } });
    if (current.assigneeId && current.assigneeId !== actor) {
      writes.push({ Delete: { TableName: table, Key: assignmentKey(current.assigneeId, id) } });
      eventAction = 'claim_replaced_after_expiry';
    }
    eventDetails = { claimExpiresAt: next.claimExpiresAt };
  } else if (action === 'release') {
    if (!active(current, now) || current.assigneeId !== actor) return fail(403, 'NOT_ASSIGNEE', 'Only the current assignee can release this claim.');
    next.state = 'open'; delete next.assigneeId; delete next.claimExpiresAt;
    writes.push({ Delete: { TableName: table, Key: assignmentKey(actor, id) } });
    writes.push({ Put: { TableName: table, Item: { pk: `MEMBER#${actor}`, sk: `PAST#CASE#${id}`, caseId: id, status: 'released', updatedAt: now } } });
  } else if (action === 'outcome') {
    if (!active(current, now) || current.assigneeId !== actor) return fail(403, 'NOT_ASSIGNEE', 'Only the current assignee can record an outcome.');
    if (body.quantityDelivered > (current.remaining ?? current.quantity)) return fail(400, 'EXCESS_QUANTITY', 'Delivered quantity exceeds what is still needed.');
    next.state = 'awaiting_confirmation';
    next.pendingOutcome = { delivered: body.delivered.trim(), quantityDelivered: body.quantityDelivered, actorId: actor, recordedAt: now };
    delete next.assigneeId; delete next.claimExpiresAt;
    writes.push({ Delete: { TableName: table, Key: assignmentKey(actor, id) } });
    writes.push({ Put: { TableName: table, Item: { pk: `MEMBER#${actor}`, sk: `PAST#CASE#${id}`, caseId: id, status: 'awaiting_confirmation', updatedAt: now } } });
    eventDetails = { delivered: body.delivered.trim(), quantityDelivered: body.quantityDelivered };
  } else if (action === 'decision') {
    if (current.reporterId !== actor) return fail(403, 'NOT_REPORTER', 'Only the reporter can decide the outcome.');
    if (current.state !== 'awaiting_confirmation' || !current.pendingOutcome) return fail(409, 'NO_OUTCOME', 'There is no outcome awaiting confirmation.');
    const remaining = (current.remaining ?? current.quantity) - current.pendingOutcome.quantityDelivered;
    if (body.decision === 'confirm' && remaining !== 0) return fail(400, 'PARTIAL_OUTCOME', 'Some items are still needed. Reopen the request.');
    if (body.decision === 'reopen' && remaining === 0) return fail(400, 'FULL_OUTCOME', 'All requested items were delivered. Confirm completion.');
    next.remaining = remaining; next.state = body.decision === 'confirm' ? 'closed' : 'open';
    delete next.pendingOutcome;
    if (next.state === 'closed') { delete next.gsi1pk; delete next.gsi1sk; }
    eventAction = next.state === 'closed' ? 'closed' : 'reopened';
    eventDetails = { quantityDelivered: current.pendingOutcome.quantityDelivered, remaining, reason: body.reason?.trim() ?? '' };
    writes.push({ Put: { TableName: table, Item: { pk: `MEMBER#${current.pendingOutcome.actorId}`, sk: `PAST#CASE#${id}`, caseId: id, status: next.state === 'closed' ? 'completed' : 'partial', updatedAt: now } } });
  }

  const result = view(next);
  writes.unshift({ Put: { TableName: table, Item: next, ConditionExpression: '#version = :version', ExpressionAttributeNames: { '#version': 'version' }, ExpressionAttributeValues: { ':version': current.version } } });
  writes.push({ Put: { TableName: table, Item: { pk: `CASE#${id}`, sk: `EVENT#${now}#${body.mutationId}`, action: eventAction, actorId: actor, at: now, ...eventDetails }, ConditionExpression: 'attribute_not_exists(pk)' } });
  writes.push({ Put: { TableName: table, Item: { ...mutationKey, fingerprint, result }, ConditionExpression: 'attribute_not_exists(pk)' } });
  try { await db.send(new TransactWriteCommand({ TransactItems: writes })); }
  catch (failure) {
    const { Item: saved } = await db.send(new GetCommand({ TableName: table, Key: mutationKey, ConsistentRead: true }));
    if (saved) return saved.fingerprint === fingerprint ? response(200, { case: saved.result, replayed: true }) : fail(409, 'MUTATION_CONFLICT', 'This action ID was used with different details.');
    if (failure.name === 'TransactionCanceledException' || failure.name === 'ConditionalCheckFailedException') return fail(409, 'VERSION_CONFLICT', 'The request changed. Reload it and try again.');
    throw failure;
  }
  return response(200, { case: result });
}

export const caseIsActivelyClaimed = active;
