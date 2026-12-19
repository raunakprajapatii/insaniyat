import { randomUUID } from 'node:crypto';
import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import sharp from 'sharp';

const s3 = new S3Client({});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reply = (statusCode, body) => ({ statusCode, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(body) });
const fail = (status, code, message) => reply(status, { error: { code, message } });

export async function handleOutcomePhoto(db, table, event, actor, bucket = process.env.PHOTO_BUCKET, storage = s3) {
  const upload = event.routeKey === 'POST /cases/{id}/outcome-photo';
  const read = event.routeKey === 'GET /cases/{id}/outcome-photo';
  if (!upload && !read) return null;
  const id = event.pathParameters?.id;
  if (!UUID.test(id ?? '')) return fail(400, 'VALIDATION_ERROR', 'Invalid request ID.');
  const key = { pk: `CASE#${id}`, sk: 'META' };
  const { Item: item } = await db.send(new GetCommand({ TableName: table, Key: key, ConsistentRead: true }));
  if (!item) return fail(404, 'NOT_FOUND', 'Request not found.');
  if (item.state !== 'awaiting_confirmation' || !item.pendingOutcome) return fail(409, 'NO_OUTCOME', 'There is no delivery awaiting confirmation.');
  if (!bucket) return fail(500, 'STORAGE_UNAVAILABLE', 'Photo storage is unavailable.');
  if (read) {
    if (item.reporterId !== actor && item.pendingOutcome.actorId !== actor) return fail(403, 'FORBIDDEN', 'Only the reporter and volunteer can view this delivery photo.');
    if (!item.pendingOutcome.photoKey) return fail(404, 'NOT_FOUND', 'No delivery photo attached.');
    const url = await getSignedUrl(storage, new GetObjectCommand({ Bucket: bucket, Key: item.pendingOutcome.photoKey }), { expiresIn: 300 });
    return reply(200, { url, expiresIn: 300 });
  }
  if (item.pendingOutcome.actorId !== actor) return fail(403, 'FORBIDDEN', 'Only the volunteer who recorded this delivery can add its photo.');
  let body;
  try { body = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString() : event.body); }
  catch { return fail(400, 'VALIDATION_ERROR', 'Invalid photo request.'); }
  if (!body || Array.isArray(body) || typeof body !== 'object' || Object.keys(body).some(field => !['data', 'expectedVersion'].includes(field)) ||
    !Number.isSafeInteger(body.expectedVersion) || body.expectedVersion < 1 || typeof body.data !== 'string' ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data) || body.data.length > 4_000_000) return fail(400, 'VALIDATION_ERROR', 'Provide a photo under 3 MB and the current request version.');
  if (body.expectedVersion !== item.version) return fail(409, 'VERSION_CONFLICT', 'The request changed. Reload and try again.');
  let clean;
  try {
    const bytes = Buffer.from(body.data, 'base64');
    if (bytes.length > 3_000_000) throw Error('too large');
    const photo = sharp(bytes, { failOn: 'error', limitInputPixels: 12_000_000 });
    const meta = await photo.metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw Error('unsupported format');
    clean = await photo.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  } catch { return fail(400, 'INVALID_PHOTO', 'Use a valid JPEG, PNG or WebP image under 3 MB.'); }
  const photoKey = `outcomes/${id}/${randomUUID()}.jpg`;
  await storage.send(new PutObjectCommand({ Bucket: bucket, Key: photoKey, Body: clean, ContentType: 'image/jpeg', ServerSideEncryption: 'AES256' }));
  try {
    await db.send(new UpdateCommand({ TableName: table, Key: key,
      UpdateExpression: 'SET pendingOutcome.photoKey = :photo, #version = :next',
      ConditionExpression: '#version = :expected AND #state = :awaiting AND pendingOutcome.actorId = :actor',
      ExpressionAttributeNames: { '#version': 'version', '#state': 'state' },
      ExpressionAttributeValues: { ':photo': photoKey, ':next': item.version + 1, ':expected': item.version, ':awaiting': 'awaiting_confirmation', ':actor': actor } }));
  } catch {
    await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: photoKey }));
    return fail(409, 'VERSION_CONFLICT', 'The request changed. Reload and try again.');
  }
  if (item.pendingOutcome.photoKey) await storage.send(new DeleteObjectCommand({ Bucket: bucket, Key: item.pendingOutcome.photoKey }));
  return reply(200, { hasPhoto: true, version: item.version + 1 });
}
