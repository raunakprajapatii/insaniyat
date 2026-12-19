import { createHash } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { caseIsActivelyClaimed, handleCaseAction } from './case-actions.mjs';
import { handleReview } from './review.mjs';
import { handleClarification } from './clarification.mjs';
import { handleFlag } from './flags.mjs';
import { handleOutcomePhoto } from './outcome-photos.mjs';
import { handlePhoto } from './photos.mjs';

const CITY = 'Bhopal';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const error = (statusCode, code, message) => reply(statusCode, { error: { code, message } });
const summary = item => ({ id: item.id, city: item.city, category: item.category, need: item.need, quantity: item.quantity, remaining: item.remaining ?? item.quantity, locality: item.locality, landmark: item.landmark, publicLocation: item.publicLocation ?? null, hasPhoto: !!item.photoKey, observedAt: item.observedAt, createdAt: item.createdAt, state: item.state === 'claimed' && !caseIsActivelyClaimed(item, new Date().toISOString()) ? 'open' : item.state, version: item.version, claimExpiresAt: item.claimExpiresAt ?? null });

function readBody(event) {
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body;
    return JSON.parse(raw);
  } catch { return null; }
}

function validate(body) {
  if (!body || Array.isArray(body) || typeof body !== 'object') return false;
  if (Object.keys(body).some(key => !['id', 'category', 'need', 'quantity', 'city', 'locality', 'landmark', 'preciseAddress', 'observedAt', 'consentToShare', 'publicLocation'].includes(key))) return false;
  const point = body.publicLocation;
  if (point !== undefined && (!point || Array.isArray(point) || Object.keys(point).sort().join(',') !== 'latitude,longitude' ||
    typeof point.latitude !== 'number' || typeof point.longitude !== 'number' ||
    !Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) ||
    point.latitude < 23.05 || point.latitude > 23.45 || point.longitude < 77.2 || point.longitude > 77.65)) return false;
  const validText = (value, maximum) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maximum;
  const observed = Date.parse(body.observedAt);
  return UUID.test(body.id) && ['people', 'animals'].includes(body.category) &&
    validText(body.need, 300) && Number.isSafeInteger(body.quantity) && body.quantity > 0 && body.quantity <= 10000 &&
    typeof body.city === 'string' && body.city.trim().toLowerCase() === CITY.toLowerCase() &&
    validText(body.locality, 100) && validText(body.landmark, 120) && validText(body.preciseAddress, 250) &&
    typeof body.observedAt === 'string' && Number.isFinite(observed) && observed <= Date.now() + 300000 && observed >= Date.now() - 604800000 &&
    (body.category === 'animals' ? body.consentToShare === undefined : typeof body.consentToShare === 'boolean');
}

export function createCasesHandler(db, table) {
  return async event => {
    const claims = event.requestContext?.authorizer?.jwt?.claims;
    if (!claims?.sub || claims.token_use !== 'access') return error(401, 'UNAUTHENTICATED', 'Sign in with an access token.');
    try {
      const actionResponse = await handleCaseAction(db, table, event, claims.sub, Number(process.env.CLAIM_TTL_SECONDS) || 7200);
      if (actionResponse) return actionResponse;
      const reviewResponse = await handleReview(db, table, event, claims.sub);
      if (reviewResponse) return reviewResponse;
      const clarificationResponse = await handleClarification(db, table, event, claims.sub);
      if (clarificationResponse) return clarificationResponse;
      const flagResponse = await handleFlag(db, table, event, claims.sub);
      if (flagResponse) return flagResponse;
      const photoResponse = await handlePhoto(db, table, event, claims.sub);
      if (photoResponse) return photoResponse;
      const outcomePhotoResponse = await handleOutcomePhoto(db, table, event, claims.sub);
      if (outcomePhotoResponse) return outcomePhotoResponse;
      if (event.routeKey === 'POST /cases') {
        const body = readBody(event);
        if (!validate(body)) return error(400, 'VALIDATION_ERROR', 'Check the request details, Bhopal location, consent and observation time.');
        const { Item: member } = await db.send(new GetCommand({ TableName: table, Key: { pk: `MEMBER#${claims.sub}`, sk: 'PROFILE' } }));
        if (!member?.displayName) return error(403, 'PROFILE_REQUIRED', 'Save your profile before posting.');
        const now = new Date().toISOString();
        const normalized = {
          category: body.category, need: body.need.trim(), quantity: body.quantity, city: CITY,
          locality: body.locality.trim(), landmark: body.landmark.trim(), preciseAddress: body.preciseAddress.trim(),
          observedAt: new Date(body.observedAt).toISOString(), consentToShare: body.consentToShare ?? null,
          publicLocation: body.publicLocation ?? null,
        };
        const fingerprint = createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
        const state = body.category === 'people' && !body.consentToShare ? 'review' : 'open';
        const publicItem = {
          pk: `CASE#${body.id}`, sk: 'META', id: body.id, reporterId: claims.sub, fingerprint,
          city: CITY, category: normalized.category, need: normalized.need, quantity: normalized.quantity,
          locality: normalized.locality, landmark: normalized.landmark, publicLocation: normalized.publicLocation, observedAt: normalized.observedAt,
          state, version: 1, createdAt: now, remaining: normalized.quantity,
          ...(state === 'open' ? { gsi1pk: `CITY#${CITY}`, gsi1sk: `CASE#${now}#${body.id}` } : { gsi1pk: `REVIEW#${CITY}`, gsi1sk: `CASE#${now}#${body.id}` }),
        };
        const writes = [
          { Put: { TableName: table, Item: publicItem, ConditionExpression: 'attribute_not_exists(pk)' } },
          { Put: { TableName: table, Item: { pk: `CASE#${body.id}`, sk: 'PRIVATE', preciseAddress: normalized.preciseAddress, consentToShare: normalized.consentToShare }, ConditionExpression: 'attribute_not_exists(pk)' } },
          { Put: { TableName: table, Item: { pk: `CASE#${body.id}`, sk: `EVENT#${now}#${body.id}`, action: 'posted', actorId: claims.sub, at: now }, ConditionExpression: 'attribute_not_exists(pk)' } },
          { Put: { TableName: table, Item: { pk: `MEMBER#${claims.sub}`, sk: `REPORT#${body.id}`, caseId: body.id, createdAt: now }, ConditionExpression: 'attribute_not_exists(pk)' } },
        ];
        if (state === 'open') writes.push({ Put: { TableName: table, Item: { pk: `ALERT#${body.id}`, sk: 'META', caseId: body.id, city: CITY, category: body.category, need: normalized.need, locality: normalized.locality, createdAt: now, gsi1pk: `CITY#${CITY}`, gsi1sk: `ALERT#${now}#${body.id}` }, ConditionExpression: 'attribute_not_exists(pk)' } });
        try { await db.send(new TransactWriteCommand({ TransactItems: writes })); }
        catch (writeError) {
          const { Item: prior } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${body.id}`, sk: 'META' }, ConsistentRead: true }));
          if (prior?.reporterId === claims.sub && prior.fingerprint === fingerprint) return reply(200, { case: summary(prior) });
          if (prior) return error(409, 'ID_CONFLICT', 'This request ID was used for different details.');
          throw writeError;
        }
        return reply(201, { case: summary(publicItem) });
      }
      if (event.routeKey === 'GET /cities/{city}/requests') {
        if (event.pathParameters?.city?.toLowerCase() !== CITY.toLowerCase()) return error(400, 'UNSUPPORTED_CITY', 'Choose Bhopal.');
        const token = event.queryStringParameters?.nextToken;
        let start;
        if (token) {
          try { start = JSON.parse(Buffer.from(token, 'base64url').toString()); }
          catch { return error(400, 'INVALID_CURSOR', 'Reload the request list.'); }
          if (start?.gsi1pk !== `CITY#${CITY}` || !String(start?.gsi1sk).startsWith('CASE#')) return error(400, 'INVALID_CURSOR', 'Reload the request list.');
        }
        const result = await db.send(new QueryCommand({ TableName: table, IndexName: 'CityFeed', KeyConditionExpression: 'gsi1pk = :city AND begins_with(gsi1sk, :kind)', ExpressionAttributeValues: { ':city': `CITY#${CITY}`, ':kind': 'CASE#' }, ScanIndexForward: false, Limit: 30, ...(start ? { ExclusiveStartKey: start } : {}) }));
        return reply(200, { cases: (result.Items ?? []).map(summary), nextToken: result.LastEvaluatedKey ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64url') : null });
      }
      if (event.routeKey === 'GET /cities/{city}/alerts') {
        if (event.pathParameters?.city?.toLowerCase() !== CITY.toLowerCase()) return error(400, 'UNSUPPORTED_CITY', 'Choose Bhopal.');
        const result = await db.send(new QueryCommand({ TableName: table, IndexName: 'CityFeed', KeyConditionExpression: 'gsi1pk = :city AND begins_with(gsi1sk, :kind)', ExpressionAttributeValues: { ':city': `CITY#${CITY}`, ':kind': 'ALERT#' }, ScanIndexForward: false, Limit: 30 }));
        return reply(200, { alerts: (result.Items ?? []).map(item => ({ caseId: item.caseId, category: item.category, need: item.need, locality: item.locality, createdAt: item.createdAt })) });
      }
      if (event.routeKey === 'GET /cases/{id}') {
        const id = event.pathParameters?.id;
        if (!UUID.test(id ?? '')) return error(400, 'VALIDATION_ERROR', 'Invalid request ID.');
        const { Item: item } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'META' }, ConsistentRead: true }));
        if (!item) return error(404, 'NOT_FOUND', 'Request not found.');
        const isReporter = item.reporterId === claims.sub;
        let isCoordinator = false;
        if (item.state === 'review' && !isReporter) {
          const { Item: grant } = await db.send(new GetCommand({ TableName: table, Key: { pk: `COORDINATOR#${claims.sub}`, sk: 'GRANT' }, ConsistentRead: true }));
          isCoordinator = grant?.active === true;
          if (!isCoordinator) return error(404, 'NOT_FOUND', 'Request not found.');
        }
        const claimedByYou = caseIsActivelyClaimed(item, new Date().toISOString()) && item.assigneeId === claims.sub;
        const { Items: history = [] } = await db.send(new QueryCommand({ TableName: table, KeyConditionExpression: 'pk = :case AND begins_with(sk, :event)', ExpressionAttributeValues: { ':case': `CASE#${id}`, ':event': 'EVENT#' }, ScanIndexForward: false, Limit: 30 }));
        const pendingActor = item.pendingOutcome?.actorId === claims.sub;
        const result = { ...summary(item), isReporter, claimedByYou, canUploadOutcomePhoto: item.state === 'awaiting_confirmation' && pendingActor, ...((isReporter || isCoordinator) && item.clarification ? { clarification: item.clarification } : {}), ...((isReporter || isCoordinator) && item.flag ? { flag: item.flag } : {}), history: history.map(record => ({ action: record.action, at: record.at, delivered: record.delivered, quantityDelivered: record.quantityDelivered, remaining: record.remaining, ...((isReporter || isCoordinator) && ['review_clarify', 'clarification_reply', 'flagged'].includes(record.action) ? { reason: record.reason } : {}) })) };
        const pendingSummary = item.pendingOutcome ? { delivered: item.pendingOutcome.delivered, quantityDelivered: item.pendingOutcome.quantityDelivered, recordedAt: item.pendingOutcome.recordedAt, hasPhoto: !!item.pendingOutcome.photoKey } : null;
        if (!isReporter && !claimedByYou && !isCoordinator) return reply(200, { case: { ...result, ...(pendingActor && pendingSummary ? { pendingOutcome: pendingSummary } : {}) } });
        const { Item: privateItem } = await db.send(new GetCommand({ TableName: table, Key: { pk: `CASE#${id}`, sk: 'PRIVATE' }, ConsistentRead: true }));
        return reply(200, { case: { ...result, preciseAddress: privateItem?.preciseAddress, ...((isReporter || isCoordinator) ? { consentToShare: privateItem?.consentToShare } : {}), ...((isReporter || pendingActor) && pendingSummary ? { pendingOutcome: pendingSummary } : {}) } });
      }
      return error(404, 'NOT_FOUND', 'Route not found.');
    } catch (failure) {
      console.error(JSON.stringify({ requestId: event.requestContext?.requestId, errorType: failure.name }));
      return error(500, 'INTERNAL_ERROR', 'Unable to complete the request. Try again.');
    }
  };
}

export const handler = createCasesHandler(DynamoDBDocumentClient.from(new DynamoDBClient({})), process.env.TABLE_NAME);
