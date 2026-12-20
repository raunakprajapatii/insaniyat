import test from 'node:test';
import assert from 'node:assert/strict';
import { handleCaseAction } from '../src/case-actions.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const mutation = n => `b4e5192a-56f9-4eae-a71e-${String(n).padStart(12, '0')}`;
const event = (routeKey, actor, body) => ({ routeKey, pathParameters: { id }, body: body && JSON.stringify(body) });
const body = (n, expectedVersion, more = {}) => ({ mutationId: mutation(n), expectedVersion, ...more });

function fakeDb() {
  const items = new Map();
  const itemKey = item => `${item.pk}|${item.sk}`;
  const put = item => items.set(itemKey(item), structuredClone(item));
  put({ pk: `CASE#${id}`, sk: 'META', id, reporterId: 'alice', city: 'Bhopal', category: 'animals', need: 'Bedding', quantity: 2, remaining: 2, locality: 'Arera Colony', landmark: 'Shelter', state: 'open', version: 1, createdAt: new Date().toISOString(), observedAt: new Date().toISOString(), gsi1pk: 'CITY#Bhopal', gsi1sk: `CASE#now#${id}` });
  put({ pk: `CASE#${id}`, sk: 'PRIVATE', preciseAddress: 'Private meeting point' });
  for (const actor of ['bob', 'charlie']) put({ pk: `MEMBER#${actor}`, sk: 'PROFILE', displayName: actor });
  return { items, put, async send(command) {
    const input = command.input;
    if (input.Key) return { Item: structuredClone(items.get(itemKey(input.Key))) };
    if (input.KeyConditionExpression) {
      const pk = input.ExpressionAttributeValues[':member'];
      const prefix = input.ExpressionAttributeValues[':case'] ?? input.ExpressionAttributeValues[':past'];
      return { Items: [...items.values()].filter(item => item.pk === pk && item.sk.startsWith(prefix)).map(item => structuredClone(item)) };
    }
    if (input.TransactItems) {
      for (const action of input.TransactItems) {
        const write = action.Put ?? action.Delete;
        if (!action.Put) continue;
        const prior = items.get(itemKey(write.Item));
        if (write.ConditionExpression?.includes('#version') && prior?.version !== write.ExpressionAttributeValues[':version']) throw Object.assign(Error('stale'), { name: 'TransactionCanceledException' });
        if (write.ConditionExpression?.includes('attribute_not_exists(pk) OR') && prior && prior.claimExpiresAt > write.ExpressionAttributeValues[':now']) throw Object.assign(Error('assigned'), { name: 'TransactionCanceledException' });
        if (write.ConditionExpression === 'attribute_not_exists(pk)' && prior) throw Object.assign(Error('duplicate'), { name: 'TransactionCanceledException' });
      }
      for (const action of input.TransactItems) {
        if (action.Put) put(action.Put.Item);
        else items.delete(itemKey(action.Delete.Key));
      }
      return {};
    }
    throw Error('Unexpected command');
  } };
}

const run = (db, route, actor, payload) => handleCaseAction(db, 'test', event(route, actor, payload), actor);
const result = response => JSON.parse(response.body);

test('concurrent claims allow one assignee and restrict directions', async () => {
  const db = fakeDb();
  const [bob, charlie] = await Promise.all([run(db, 'POST /cases/{id}/claim', 'bob', body(1, 1)), run(db, 'POST /cases/{id}/claim', 'charlie', body(2, 1))]);
  assert.deepEqual([bob.statusCode, charlie.statusCode].sort(), [200, 409]);
  const winner = bob.statusCode === 200 ? 'bob' : 'charlie';
  const loser = winner === 'bob' ? 'charlie' : 'bob';
  assert.equal((await run(db, 'GET /cases/{id}/directions', winner)).statusCode, 200);
  assert.equal((await run(db, 'GET /cases/{id}/directions', loser)).statusCode, 403);
  assert.equal(result(await run(db, 'GET /me/commitments', winner)).cases.length, 1);
});

test('release, expiry and replacement revoke former assignee access', async () => {
  const db = fakeDb();
  assert.equal((await run(db, 'POST /cases/{id}/claim', 'bob', body(3, 1))).statusCode, 200);
  assert.equal((await run(db, 'POST /cases/{id}/release', 'bob', body(4, 2))).statusCode, 200);
  assert.equal(result(await run(db, 'GET /me/commitments', 'bob')).pastCases[0].commitmentStatus, 'released');
  assert.equal((await run(db, 'GET /cases/{id}/directions', 'bob')).statusCode, 403);
  assert.equal((await run(db, 'POST /cases/{id}/claim', 'bob', body(5, 3))).statusCode, 200);
  db.items.get(`CASE#${id}|META`).claimExpiresAt = '2000-01-01T00:00:00.000Z';
  assert.equal((await run(db, 'GET /cases/{id}/directions', 'bob')).statusCode, 403);
  assert.equal((await run(db, 'POST /cases/{id}/claim', 'charlie', body(6, 4))).statusCode, 200);
  assert.equal(result(await run(db, 'GET /me/commitments', 'bob')).cases.length, 0);
});

test('partial outcome reopens with remaining need and retries do not duplicate history', async () => {
  const db = fakeDb();
  await run(db, 'POST /cases/{id}/claim', 'bob', body(7, 1));
  const payload = body(8, 2, { delivered: 'One blanket', quantityDelivered: 1 });
  assert.equal(result(await run(db, 'POST /cases/{id}/outcome', 'bob', payload)).case.state, 'awaiting_confirmation');
  assert.equal(result(await run(db, 'POST /cases/{id}/outcome', 'bob', payload)).replayed, true);
  assert.equal((await run(db, 'GET /cases/{id}/directions', 'bob')).statusCode, 403);
  assert.equal((await run(db, 'POST /cases/{id}/decision', 'bob', body(9, 3, { decision: 'reopen' }))).statusCode, 403);
  const decision = await run(db, 'POST /cases/{id}/decision', 'alice', body(10, 3, { decision: 'reopen', reason: 'One still needed' }));
  assert.equal(result(decision).case.remaining, 1);
  assert.equal(result(decision).case.state, 'open');
  assert.equal(result(await run(db, 'GET /me/commitments', 'bob')).pastCases[0].commitmentStatus, 'partial');
  assert.equal([...db.items.values()].filter(item => item.sk.startsWith('EVENT#') && item.action === 'outcome').length, 1);
});

test('full outcome closes only after reporter confirmation', async () => {
  const db = fakeDb();
  await run(db, 'POST /cases/{id}/claim', 'bob', body(11, 1));
  await run(db, 'POST /cases/{id}/outcome', 'bob', body(12, 2, { delivered: 'Two blankets', quantityDelivered: 2 }));
  const decided = await run(db, 'POST /cases/{id}/decision', 'alice', body(13, 3, { decision: 'confirm' }));
  assert.equal(result(decided).case.state, 'closed');
  assert.equal(result(decided).case.remaining, 0);
  assert.equal(result(await run(db, 'GET /me/commitments', 'bob')).pastCases[0].commitmentStatus, 'completed');
  assert.equal(db.items.get(`CASE#${id}|META`).gsi1pk, undefined);
});
