import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { handleOutcomePhoto } from '../src/outcome-photos.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const event = (routeKey, body) => ({ routeKey, pathParameters: { id }, body: JSON.stringify(body) });
const item = { id, state: 'awaiting_confirmation', version: 4, reporterId: 'reporter', pendingOutcome: { actorId: 'volunteer', delivered: 'Blankets', quantityDelivered: 2 } };

test('only the recording volunteer can upload delivery proof', async () => {
  const db = { send: async () => ({ Item: item }) };
  const result = await handleOutcomePhoto(db, 'table', event('POST /cases/{id}/outcome-photo', { data: 'aGVsbG8=', expectedVersion: 4 }), 'stranger', 'bucket');
  assert.equal(result.statusCode, 403);
});

test('valid delivery photo is saved against the pending outcome', async () => {
  const calls = [];
  const db = { async send(command) { calls.push(command.input); return calls.length === 1 ? { Item: item } : {}; } };
  const storage = { async send(command) { calls.push(command.input); return {}; } };
  const data = (await sharp({ create: { width: 2, height: 2, channels: 3, background: '#aabbcc' } }).png().toBuffer()).toString('base64');
  const result = await handleOutcomePhoto(db, 'table', event('POST /cases/{id}/outcome-photo', { data, expectedVersion: 4 }), 'volunteer', 'bucket', storage);
  assert.equal(result.statusCode, 200);
  assert.equal(calls[1].ContentType, 'image/jpeg');
  assert.equal(calls[2].ExpressionAttributeValues[':actor'], 'volunteer');
  assert.match(calls[2].UpdateExpression, /pendingOutcome\.photoKey/);
});
