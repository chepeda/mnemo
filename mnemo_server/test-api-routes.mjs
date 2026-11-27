/** Test registered routes and local responses without sockets or real credentials. */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as language from './aiLanguage.js';
const routes = new Map();
const app = {
  use() {}, listen() {},
  get(path, handler) { routes.set(`GET ${path}`, handler); },
  post(path, handler) { routes.set(`POST ${path}`, handler); },
};
const express = Object.assign(() => app, { json: () => () => {} });
let calls = 0;
class OpenAI {
  responses = { create() { calls++; throw new Error('Unexpected OpenAI request'); } };
}
const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
for (const file of ['majorGeneration.js', 'majorLexiconData.json', 'majorLexiconExtraData.json']) {
  assert.equal(existsSync(new URL(`./${file}`, import.meta.url)), false);
}
assert.doesNotMatch(source, /\/api\/major\/|majorGeneration\.js/);
runInNewContext(source.replace(/^import .*;\r?$/gm, ''), {
  express, cors: () => () => {}, dotenv: { config() {} }, OpenAI,
  process: { env: { OPENAI_API_KEY: 'dummy-test-only' } }, console, ...language,
}, { filename: 'index.js' });
assert.deepEqual([...routes.keys()].sort(), [
  'GET /api/health', 'GET /api/lists/:subtype/template',
  'POST /api/symbols/generate', 'POST /api/symbols/generate-pair',
  'POST /api/symbols/generate-pair-partner', 'POST /api/symbols/regenerate',
].sort());
async function request(route, req) {
  let status = 200, result;
  await routes.get(route)(req, { status(code) { status = code; return this; },
    json(data) { result = JSON.parse(JSON.stringify(data)); return this; } });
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
assert.equal(calls, 0);
console.log('API: six regular routes, all list templates, no Major endpoint and no external calls.');
