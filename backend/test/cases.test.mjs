import test from 'node:test';
import assert from 'node:assert/strict';
import { createCasesHandler } from '../src/cases.mjs';

const id = 'b4e5192a-56f9-4eae-a71e-97621c78648b';
const request = (category = 'animals', consentToShare) => ({ id, category, need: 'Dry bedding', quantity: 2, city: 'Bhopal', locality: 'Arera Colony', landmark: 'Community shelter', preciseAddress: 'Private meeting point', observedAt: new Date().toISOString(), ...(consentToShare === undefined ? {} : { consentToShare }) });
const event = (routeKey, body, actor = 'alice') => ({ routeKey, body: JSON.stringify(body), pathParameters: { city: 'Bhopal', id }, requestContext: { authorizer: { jwt: { claims: { sub: actor, token_use: 'access' } } } } });

test('publishes an animal case, private detail, and city alert atomically', async () => {
  const calls = [];
  const handler = createCasesHandler({ async send(command) { calls.push(command.input); if (calls.length === 1) return { Item: { displayName: 'Alice' } }; return {}; } }, 'test');
  const result = await handler(event('POST /cases', request()));
  assert.equal(result.statusCode, 201);
  assert.equal(calls[1].TransactItems.length, 3);
  assert.equal(calls[1].TransactItems[0].Put.Item.preciseAddress, undefined);
  assert.equal(calls[1].TransactItems[1].Put.Item.preciseAddress, 'Private meeting point');
});

test('uncertain human consent stays out of the city index and alerts', async () => {
  const calls = [];
  const handler = createCasesHandler({ async send(command) { calls.push(command.input); if (calls.length === 1) return { Item: { displayName: 'Alice' } }; return {}; } }, 'test');
  const result = await handler(event('POST /cases', request('people', false)));
  assert.equal(JSON.parse(result.body).case.state, 'review');
  assert.equal(calls[1].TransactItems.length, 2);
  assert.equal(calls[1].TransactItems[0].Put.Item.gsi1pk, undefined);
});

test('rejects invalid input before writing', async () => {
  const handler = createCasesHandler({ async send() { throw Error('Database must not be called'); } }, 'test');
  for (const body of [{ ...request(), city: 'Delhi' }, { ...request(), quantity: -1 }, { ...request('people'), consentToShare: undefined }]) {
    assert.equal((await handler(event('POST /cases', body))).statusCode, 400);
  }
});

test('only the reporter receives private directions and review cases', async () => {
  const handler = createCasesHandler({ async send(command) {
    if (command.input.Key.sk === 'PRIVATE') return { Item: { preciseAddress: 'Private meeting point', consentToShare: true } };
    return { Item: { id, reporterId: 'alice', state: 'open', city: 'Bhopal', category: 'people' } };
  } }, 'test');
  assert.equal(JSON.parse((await handler(event('GET /cases/{id}', null, 'bob'))).body).case.preciseAddress, undefined);
  assert.equal(JSON.parse((await handler(event('GET /cases/{id}', null, 'alice'))).body).case.preciseAddress, 'Private meeting point');
});
