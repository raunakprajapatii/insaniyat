import test from 'node:test';
import assert from 'node:assert/strict';
import { handleClarification } from '../src/clarification.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const event = body => ({ routeKey: 'POST /cases/{id}/clarification', pathParameters: { id }, body: JSON.stringify(body) });
const current = { id, reporterId: 'alice', state: 'review', version: 3, category: 'people', clarification: { status: 'awaiting_reporter', question: 'Do you have permission?', askedAt: '2026-12-19T00:00:00Z' } };

test('only the reporter can answer a pending clarification', async () => {
  const db = { send: async () => ({ Item: current }) };
  const body = { response: 'Yes, I confirmed it.', consentToShare: true, expectedVersion: 3 };
  assert.equal((await handleClarification(db, 'table', event(body), 'stranger')).statusCode, 403);
  assert.equal((await handleClarification(db, 'table', event({ ...body, expectedVersion: 2 }), 'alice')).statusCode, 409);
  assert.equal((await handleClarification(db, 'table', event({ ...body, response: ' ' }), 'alice')).statusCode, 400);
});

test('reply reopens coordinator review and updates consent atomically', async () => {
  const calls = [];
  const db = { async send(command) { calls.push(command.input); return calls.length === 1 ? { Item: current } : {}; } };
  const result = await handleClarification(db, 'table', event({ response: ' Yes, I confirmed it. ', consentToShare: true, expectedVersion: 3 }), 'alice');
  assert.equal(result.statusCode, 200);
  const writes = calls[1].TransactItems;
  assert.equal(writes[0].Put.Item.clarification.status, 'answered');
  assert.equal(writes[0].Put.Item.clarification.response, 'Yes, I confirmed it.');
  assert.ok(writes[0].Put.Item.gsi1sk.startsWith('CASE#'));
  assert.equal(writes[1].Put.Item.action, 'clarification_reply');
  assert.equal(writes[2].Update.ExpressionAttributeValues[':consent'], true);
});
