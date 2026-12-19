import test from 'node:test';
import assert from 'node:assert/strict';
import { handleFlag } from '../src/flags.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const event = body => ({ routeKey: 'POST /cases/{id}/flag', pathParameters: { id }, body: JSON.stringify(body) });

test('flagging an open animal case hides it and queues coordinator review', async () => {
  const calls = [];
  const db = { async send(command) { calls.push(command.input); return calls.length === 1 ? { Item: { id, category: 'animals', state: 'open', version: 2 } } : {}; } };
  const result = await handleFlag(db, 'table', event({ reason: ' Location looks wrong ', expectedVersion: 2 }), 'member');
  assert.equal(result.statusCode, 200);
  const writes = calls[1].TransactItems;
  assert.equal(writes[0].Put.Item.gsi1pk, 'REVIEW#Bhopal');
  assert.equal(writes[0].Put.Item.flag.reason, 'Location looks wrong');
  assert.equal(writes[1].Put.Item.action, 'flagged');
  assert.deepEqual(writes[2].Delete.Key, { pk: `ALERT#${id}`, sk: 'META' });
});

test('flagging rejects people cases and stale versions', async () => {
  const db = { send: async () => ({ Item: { id, category: 'people', state: 'open', version: 2 } }) };
  assert.equal((await handleFlag(db, 'table', event({ reason: 'Concern', expectedVersion: 2 }), 'member')).statusCode, 400);
  const animal = { send: async () => ({ Item: { id, category: 'animals', state: 'open', version: 2 } }) };
  assert.equal((await handleFlag(animal, 'table', event({ reason: 'Concern', expectedVersion: 1 }), 'member')).statusCode, 409);
});
