/** Test registered routes and local responses without sockets or real credentials. */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { mockServer } from './testSupport.mjs';
const server = mockServer();
const { routes } = server;
const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
for (const file of ['majorGeneration.js', 'majorLexiconData.json', 'majorLexiconExtraData.json']) {
  assert.equal(existsSync(new URL(`./${file}`, import.meta.url)), false);
}
assert.doesNotMatch(source, /\/api\/major\/|majorGeneration\.js/);
server.run();
assert.deepEqual([...routes.keys()].sort(), [
  'GET /api/health', 'GET /api/lists/:subtype/template',
  'POST /api/symbols/generate', 'POST /api/symbols/generate-pair',
  'POST /api/symbols/generate-pair-partner', 'POST /api/symbols/regenerate',
].sort());
async function request(route, req) {
  const path = route.slice(4).replace(':subtype', encodeURIComponent(req.params?.subtype ?? ''));
  const { status, payload: result } = await server.request('GET', path).done;
  return { status, result };
}
const health = await request('GET /api/health', {});
assert.equal(health.result.ok, true);
for (const subtype of health.result.supportedLists) {
  const response = await request('GET /api/lists/:subtype/template', { params: { subtype } });
  assert.equal(response.status, 200);
  assert.ok(response.result.items.length > 0, subtype);
}
assert.equal((await request('GET /api/lists/:subtype/template', { params: { subtype: 'unknown' } })).status, 400);
assert.equal(server.calls.length, 0);
console.log('API: six regular routes, all list templates, no Major endpoint and no external calls.');
