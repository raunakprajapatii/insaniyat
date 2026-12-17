import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const PILOT_CITY = 'Bhopal';

const database = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const response = (statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

export function createHandler(db, table) {
  return async (event) => {
    const requestId = event.requestContext?.requestId;
    const fail = (status, code, message) => response(status, { error: { code, message, requestId } });
    const claims = event.requestContext?.authorizer?.jwt?.claims;
    if (!claims?.sub || claims.token_use !== 'access') {
      return fail(401, 'UNAUTHENTICATED', 'Sign in with an access token.');
    }
    const key = { pk: `MEMBER#${claims.sub}`, sk: 'PROFILE' };
    try {
      if (event.routeKey === 'GET /me') {
        const { Item } = await db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }));
        return response(200, { profile: Item ? publicProfile(Item) : { memberId: claims.sub, displayName: '', city: PILOT_CITY, version: 0 } });
      }
      if (event.routeKey !== 'PUT /me') return fail(404, 'NOT_FOUND', 'Route not found.');
      let body;
      try {
        const raw = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body;
        body = JSON.parse(raw);
      } catch {
        return fail(400, 'INVALID_JSON', 'Send a JSON object.');
      }
      if (!body || Array.isArray(body) || typeof body !== 'object' ||
          Object.keys(body).some(key => !['displayName', 'city', 'expectedVersion'].includes(key)) ||
          typeof body.displayName !== 'string' || !body.displayName.trim() || body.displayName.trim().length > 80 ||
          typeof body.city !== 'string' || body.city.trim().toLowerCase() !== PILOT_CITY.toLowerCase() ||
          !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 0) {
        return fail(400, 'VALIDATION_ERROR', 'Provide displayName (1–80 characters), city (1–100 characters), and expectedVersion (a nonnegative integer).');
      }
      const { Attributes } = await db.send(new UpdateCommand({
        TableName: table, Key: key,
        UpdateExpression: 'SET displayName = :name, city = :city, memberId = :member, #version = :next, updatedAt = :now',
        ConditionExpression: body.expectedVersion === 0 ? 'attribute_not_exists(pk)' : '#version = :expected',
        ExpressionAttributeNames: { '#version': 'version' },
        ExpressionAttributeValues: {
          ':name': body.displayName.trim(), ':city': PILOT_CITY, ':member': claims.sub,
          ':next': body.expectedVersion + 1, ':now': new Date().toISOString(),
          ...(body.expectedVersion > 0 ? { ':expected': body.expectedVersion } : {}),
        },
        ReturnValues: 'ALL_NEW',
      }));
      return response(200, { profile: publicProfile(Attributes) });
    } catch (error) {
      if (error.name === 'ConditionalCheckFailedException') return fail(409, 'VERSION_CONFLICT', 'Reload your profile before saving again.');
      console.error(JSON.stringify({ requestId, errorType: error.name }));
      return fail(500, 'INTERNAL_ERROR', 'Unable to complete the request. Try again.');
    }
  };
}

function publicProfile(item) {
  return { memberId: item.memberId, displayName: item.displayName, city: item.city, version: item.version, updatedAt: item.updatedAt };
}

export const handler = createHandler(database, process.env.TABLE_NAME);
