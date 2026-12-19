import test from 'node:test';
import assert from 'node:assert/strict';
import { handleReview } from '../src/review.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const event = (routeKey, body) => ({ routeKey, pathParameters: { id }, body: JSON.stringify(body) });

test('review is blocked without a server grant', async () => {
  const result = await handleReview({ send: async () => ({}) }, 'table', event('GET /review/cases'), 'stranger');
  assert.equal(result.statusCode, 403);
});

test('capabilities reflect the server grant', async () => {
  for (const active of [false, true]) {
    const db = { send: async () => ({ Item: { active } }) };
    const result = await handleReview(db, 'table', event('GET /me/capabilities'), 'member');
    assert.equal(result.statusCode, 200);
    assert.deepEqual(JSON.parse(result.body), { coordinator: active });
  }
});

test('approval publishes a reviewed request and creates its alert atomically', async () => {
  const calls = [];
  const db = { async send(command) {
    calls.push(command.input);
    if (calls.length === 1) return { Item: { active: true } };
    if (calls.length === 2) return { Item: { id, state: 'review', version: 1, createdAt: '2026-12-18T00:00:00Z', category: 'people', need: 'Blankets', locality: 'TT Nagar' } };
    return {};
  } };
  const result = await handleReview(db, 'table', event('POST /cases/{id}/review', { decision: 'approve', expectedVersion: 1 }), 'coordinator');
  assert.equal(result.statusCode, 200);
  assert.equal(calls[2].TransactItems.length, 3);
  assert.equal(calls[2].TransactItems[0].Put.Item.gsi1pk, 'CITY#Bhopal');
});

test('clarification pauses coordinator decisions until the reporter answers', async () => {
  const calls = [];
  const current = { id, state: 'review', version: 2, createdAt: '2026-12-18T00:00:00Z', category: 'people' };
  const db = { async send(command) {
    calls.push(command.input);
    if (calls.length === 1) return { Item: { active: true } };
    if (calls.length === 2) return { Item: current };
    return {};
  } };
  const result = await handleReview(db, 'table', event('POST /cases/{id}/review', { decision: 'clarify', reason: 'Confirm permission', expectedVersion: 2 }), 'coordinator');
  assert.equal(result.statusCode, 200);
  assert.equal(calls[2].TransactItems[0].Put.Item.clarification.status, 'awaiting_reporter');
  assert.equal(calls[2].TransactItems[0].Put.Item.clarification.question, 'Confirm permission');
  const blocked = await handleReview({ send: async command => command.input.Key?.pk?.startsWith('COORDINATOR#') ? { Item: { active: true } } : { Item: { ...current, clarification: { status: 'awaiting_reporter' } } } }, 'table', event('POST /cases/{id}/review', { decision: 'approve', expectedVersion: 2 }), 'coordinator');
  assert.equal(blocked.statusCode, 409);
});
