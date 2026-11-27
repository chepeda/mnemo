/** Execute the actual route registration with in-memory Express and OpenAI spies.
 * No sockets, real credentials or paid requests are needed. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as major from './majorGeneration.js';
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
assert.doesNotMatch(source, /askAIForMajorSuggestions/);
runInNewContext(source.replace(/^import .*;\r?$/gm, ''), {
  express, cors: () => () => {}, dotenv: { config() {} }, OpenAI,
  process: { env: { OPENAI_API_KEY: 'dummy-test-only' } }, console,
  AbortController, ...major, ...language,
}, { filename: 'index.js' });
const handler = routes.get('POST /api/major/generate');
assert.equal(typeof handler, 'function');
async function request(body) {
  let status = 200, result;
  const res = { status(code) { status = code; return this; },
    json(data) { result = JSON.parse(JSON.stringify(data)); return this; },
    on() {}, writableEnded: true };
  await handler({ body }, res);
  assert.ok(result, 'Route must return a JSON response');
  assert.equal(calls, 0, 'Major must never invoke OpenAI');
  return { status, result };
}
const de = [['S','Z','ẞ'],['T','D'],['N'],['M'],['R'],['L'],['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
const en = [['S','Z'],['T','D'],['N'],['M'],['R'],['L'],['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']];
const base = { start: 0, values: [10,22,27], language: 'de', digits: de, excludedSymbols: [] };
const first = await request(base);
assert.equal(first.status, 200);
assert.ok(first.result.items.some(x => x.value === '22' && x.symbol === 'Nonne'));
assert.ok(first.result.unfilled.includes('27'));
const second = await request({ ...base, secondaryLanguage: 'en', secondaryDigits: en });
assert.equal(second.status, 200);
assert.ok(second.result.items.some(x => x.value === '27' && x.language === 'en' && x.symbol === 'ink'));
assert.ok(second.result.items.filter(x => x.value === '22').every(x => x.language === 'de'));
const excluded = await request({ ...base, excludedSymbols: ['Nonne'] });
assert.ok(excluded.result.items.every(x => major.majorWordKey(x.symbol) !== 'nonne'));
// Valid but intentionally unmapped sound groups force a complete dictionary miss.
const missingDigits = [...'BCDFGHJKLM'].map(letter => [letter.repeat(8)]);
for (const values of [[1], Array.from({length:100}, (_, i) => i)]) {
  const missing = await request({ ...base, values, digits: missingDigits,
    secondaryLanguage: 'en', secondaryDigits: missingDigits });
  assert.equal(missing.status, 200);
  assert.deepEqual(missing.result.items, []);
  assert.deepEqual(missing.result.unfilled, values.map(String));
}
assert.equal((await request({ ...base, digits: [] })).status, 400);
for (const response of [first, second, excluded]) {
  assert.ok(response.result.items.every(x => x.source === 'dictionary'));
  assert.equal(response.result.diagnostics.aiCalls, 0);
  assert.equal(response.result.diagnostics.aiCandidates, 0);
}
assert.equal(calls, 0);
console.log('Major: real route, dictionary hits, bilingual fallback, exclusions, single/block misses and invalid requests; zero OpenAI calls.');
