import test from 'node:test';
import assert from 'node:assert/strict';
import { handlePhoto } from '../src/photos.mjs';
import sharp from 'sharp';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const event = (routeKey, body) => ({ routeKey, pathParameters: { id }, body: JSON.stringify(body) });

test('only the reporter can upload a case photo', async () => {
  const db = { send: async () => ({ Item: { reporterId: 'alice', version: 1 } }) };
  const result = await handlePhoto(db, 'table', event('POST /cases/{id}/photo', { expectedVersion: 1, data: 'aGVsbG8=' }), 'bob', 'bucket');
  assert.equal(result.statusCode, 403);
});

test('invalid image bytes are rejected before storage', async () => {
  const db = { send: async () => ({ Item: { reporterId: 'alice', version: 1 } }) };
  const storage = { send: async () => { throw Error('Storage must not be called'); } };
  const result = await handlePhoto(db, 'table', event('POST /cases/{id}/photo', { expectedVersion: 1, data: 'aGVsbG8=' }), 'alice', 'bucket', storage);
  assert.equal(result.statusCode, 400);
  assert.equal(JSON.parse(result.body).error.code, 'INVALID_PHOTO');
});

test('valid photo is re-encoded and saved with a version check', async () => {
  const calls = [];
  const db = { send: async command => { calls.push(command.input); return calls.length === 1 ? { Item: { reporterId: 'alice', version: 1 } } : {}; } };
  const storage = { send: async command => { calls.push(command.input); return {}; } };
  const data = (await sharp({ create: { width: 2, height: 2, channels: 3, background: '#aabbcc' } }).png().toBuffer()).toString('base64');
  const result = await handlePhoto(db, 'table', event('POST /cases/{id}/photo', { expectedVersion: 1, data }), 'alice', 'bucket', storage);
  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).version, 2);
  assert.equal(calls[1].ContentType, 'image/jpeg');
  assert.equal(calls[2].ExpressionAttributeValues[':expected'], 1);
});
