import assert from 'node:assert/strict';
import { mockServer } from './testSupport.mjs';

const dummyKey = 'dummy-test-only';

function start(env) {
  return mockServer({ env: { AI_ENABLED: "true", ...env }, provider() { throw new Error(dummyKey); } });
}

for (const [configuredPort, expected] of [[undefined, 3001], ['4321', 4321], ['1', 1], ['65535', 65535]]) {
  const server = start({ OPENAI_API_KEY: dummyKey, PORT: configuredPort });
  server.run();
  assert.deepEqual(server.ports, [expected]);
  assert.deepEqual(server.clients.map(client => client.apiKey), [dummyKey]);
  assert.equal(server.clients[0].logLevel, 'off');
  assert.equal(server.clients[0].maxRetries, 0);
  assert.ok(server.messages.every(message => !String(message).includes(dummyKey)));
}

for (const apiKey of [undefined, '', ' \t ']) {
  const server = start({ OPENAI_API_KEY: apiKey });
  assert.throws(server.run, /OPENAI_API_KEY is required/);
  assert.deepEqual(server.ports, []);
  assert.deepEqual(server.clients, []);
  assert.deepEqual(server.messages, []);
}

for (const port of ['bad', '', '  ', '1.5', '0', '-1', '65536', '1e3', dummyKey]) {
  const server = start({ OPENAI_API_KEY: dummyKey, PORT: port });
  assert.throws(server.run, error => {
    assert.match(error.message, /PORT must be an integer between 1 and 65535/);
    assert.ok(!error.stack.includes(dummyKey));
    return true;
  });
  assert.deepEqual(server.ports, []);
  assert.deepEqual(server.clients, []);
  assert.deepEqual(server.messages, []);
}
const server = start({ OPENAI_API_KEY: dummyKey });
server.run();
const response = await server.request('POST', '/api/symbols/generate-pair', {
  body: { openingValue: '1', closingValue: '2' },
}).done;
assert.equal(response.status, 502);
assert.equal(response.payload.code, 'AI_UPSTREAM_ERROR');
assert.ok(server.calls.length > 0);
assert.ok(!JSON.stringify(response.payload).includes(dummyKey));
assert.ok(server.messages.some(message => message.includes('"code":"AI_UPSTREAM_ERROR"')));
assert.ok(server.messages.every(message => !String(message).includes(dummyKey)));
console.log('Backend startup configuration and credential redaction checks passed.');
