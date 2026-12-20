import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import sharp from 'sharp';

const PILOT_CITY = 'Bhopal';

const database = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const storage = new S3Client({});
const response = (statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
});

export function createHandler(db, table, bucket = process.env.PHOTO_BUCKET, photos = storage) {
  return async (event) => {
    const requestId = event.requestContext?.requestId;
    const fail = (status, code, message) => response(status, { error: { code, message, requestId } });
    const claims = event.requestContext?.authorizer?.jwt?.claims;
    if (!claims?.sub || claims.token_use !== 'access') {
      return fail(401, 'UNAUTHENTICATED', 'Sign in with an access token.');
    }
    const key = { pk: `MEMBER#${claims.sub}`, sk: 'PROFILE' };
    try {
      if (event.routeKey === 'GET /me/photo') {
        const { Item } = await db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }));
        if (!Item?.avatarKey) return fail(404, 'NOT_FOUND', 'No profile photo yet.');
        if (!bucket) return fail(500, 'STORAGE_UNAVAILABLE', 'Photo storage is unavailable.');
        const url = await getSignedUrl(photos, new GetObjectCommand({ Bucket: bucket, Key: Item.avatarKey }), { expiresIn: 300 });
        return response(200, { url });
      }
      if (event.routeKey === 'POST /me/photo') {
        let photoBody;
        try { photoBody = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); } catch { return fail(400, 'INVALID_PHOTO', 'Choose a valid photo.'); }
        if (!photoBody || Object.keys(photoBody).sort().join(',') !== 'data,expectedVersion' || !Number.isSafeInteger(photoBody.expectedVersion) || photoBody.expectedVersion < 1 || typeof photoBody.data !== 'string' || photoBody.data.length > 4_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(photoBody.data)) return fail(400, 'INVALID_PHOTO', 'Choose a photo under 3 MB.');
        let clean;
        try {
          const bytes = Buffer.from(photoBody.data, 'base64');
          if (bytes.length > 3_000_000) throw Error('too large');
          const image = sharp(bytes, { failOn: 'error', limitInputPixels: 12_000_000 });
          const meta = await image.metadata();
          if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw Error('invalid format');
          clean = await image.rotate().resize({ width: 512, height: 512, fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
        } catch { return fail(400, 'INVALID_PHOTO', 'Use a valid JPEG, PNG or WebP image under 3 MB.'); }
        if (!bucket) return fail(500, 'STORAGE_UNAVAILABLE', 'Photo storage is unavailable.');
        const { Item } = await db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }));
        if (!Item?.displayName) return fail(403, 'PROFILE_REQUIRED', 'Save your profile before adding a photo.');
        const avatarKey = `members/${claims.sub}/${crypto.randomUUID()}.jpg`;
        await photos.send(new PutObjectCommand({ Bucket: bucket, Key: avatarKey, Body: clean, ContentType: 'image/jpeg', ServerSideEncryption: 'AES256' }));
        try {
          await db.send(new UpdateCommand({ TableName: table, Key: key, UpdateExpression: 'SET avatarKey = :photo, #version = :next', ConditionExpression: '#version = :expected', ExpressionAttributeNames: { '#version': 'version' }, ExpressionAttributeValues: { ':photo': avatarKey, ':next': Item.version + 1, ':expected': photoBody.expectedVersion } }));
        } catch { await photos.send(new DeleteObjectCommand({ Bucket: bucket, Key: avatarKey })); return fail(409, 'VERSION_CONFLICT', 'Reload your profile and try again.'); }
        if (Item.avatarKey) {
          try { await photos.send(new DeleteObjectCommand({ Bucket: bucket, Key: Item.avatarKey })); }
          catch (error) { console.error(JSON.stringify({ requestId, errorType: error.name, operation: 'delete-old-avatar' })); }
        }
        return response(200, { profile: publicProfile({ ...Item, avatarKey, version: Item.version + 1 }) });
      }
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
  return { memberId: item.memberId, displayName: item.displayName, city: item.city, version: item.version, hasPhoto: !!item.avatarKey, updatedAt: item.updatedAt };
}

export const handler = createHandler(database, process.env.TABLE_NAME);
