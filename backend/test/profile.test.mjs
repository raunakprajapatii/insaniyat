import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from '../src/handler.mjs';

const event = (routeKey, body, claims = { sub: 'alice', token_use: 'access' }) => ({
  routeKey, body: JSON.stringify(body), requestContext: { requestId: 'test', authorizer: { jwt: { claims } } },
});

test('rejects missing identity and ID tokens before accessing the database', async () => {
  const handler = createHandler({ send() { throw Error('Database must not be called'); } }, 'test');
  for (const claims of [{}, { sub: 'alice', token_use: 'id' }]) {
    assert.equal((await handler(event('GET /me', null, claims))).statusCode, 401);
  }
});

test('reads only the authenticated member and omits private fields', async () => {
  const handler = createHandler({ async send(command) {
    assert.deepEqual(command.input.Key, { pk: 'MEMBER#alice', sk: 'PROFILE' });
    return { Item: { memberId: 'alice', displayName: 'Alice', city: 'Bhopal', version: 1, coordinator: true } };
  } }, 'test');
  const result = await handler(event('GET /me'));
  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).profile.coordinator, undefined);
});

test('rejects privilege fields and invalid profile inputs', async () => {
  const handler = createHandler({ send() { throw Error('Database must not be called'); } }, 'test');
  for (const body of [null, [], { displayName: 'Alice', city: 'Bhopal', expectedVersion: 0, coordinator: true },
    { displayName: '', city: 'Bhopal', expectedVersion: 0 }, { displayName: 'Alice', city: 'Bhopal', expectedVersion: -1 }]) {
    assert.equal((await handler(event('PUT /me', body))).statusCode, 400);
  }
});

test('creates profiles conditionally and uses token identity', async () => {
  const handler = createHandler({ async send(command) {
    assert.equal(command.input.ConditionExpression, 'attribute_not_exists(pk)');
    assert.equal(command.input.ExpressionAttributeValues[':member'], 'alice');
    assert.equal(command.input.ExpressionAttributeValues[':name'], 'Alice');
    assert.equal(command.input.ExpressionAttributeValues[':city'], 'Bhopal');
    return { Attributes: { memberId: 'alice', version: 1 } };
  } }, 'test');
  assert.equal((await handler(event('PUT /me', { displayName: ' Alice ', city: ' bhopal ', expectedVersion: 0 }))).statusCode, 200);
});

test('stale saves return a conflict without overwriting the current profile', async () => {
  const handler = createHandler({ async send(command) {
    assert.equal(command.input.ConditionExpression, '#version = :expected');
    assert.equal(command.input.ExpressionAttributeValues[':expected'], 2);
    throw Object.assign(new Error(), { name: 'ConditionalCheckFailedException' });
  } }, 'test');
  assert.equal((await handler(event('PUT /me', { displayName: 'Alice', city: 'Bhopal', expectedVersion: 2 }))).statusCode, 409);
});

test('new profiles default to Bhopal and other cities are rejected', async () => {
  const handler = createHandler({ async send() { return {}; } }, 'test');
  const result = await handler(event('GET /me'));
  assert.equal(JSON.parse(result.body).profile.city, 'Bhopal');
  assert.equal((await handler(event('PUT /me', { displayName: 'Alice', city: 'Delhi', expectedVersion: 0 }))).statusCode, 400);
});
