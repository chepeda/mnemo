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

const punctuation = [...".,:;!?'\"`()[]{}<>+-*/=%&|^~\\_@#$"];
assert.equal(new Set(punctuation).size, 32);
const template = await request('GET /api/lists/:subtype/template', { params: { subtype: 'specialCharacters' } });
assert.equal(template.status, 200);
assert.deepEqual(template.result.items, punctuation.map(value => ({ value })));

const generator = mockServer({ provider(payload, _options, batch) {
  const { values } = JSON.parse(payload.input[1].content);
  return { output_text: JSON.stringify({ items: values.map((value, i) => ({ value, symbol: `word-${batch}-${i}` })) }) };
} });
generator.run();
const generate = values => generator.request('POST', '/api/symbols/generate', {
  body: { subtype: 'specialCharacters', values, language: 'en' },
}).done;
const generated = await generate(punctuation);
assert.equal(generated.status, 200);
assert.deepEqual(generated.payload.items.map(item => item.value), punctuation);
assert.equal(new Set(generated.payload.items.map(item => item.symbol)).size, 32);
assert.equal((await generate([' '])).status, 400);
assert.equal((await generate(['∑'])).status, 400);
assert.equal(generator.calls.length, 2);
console.log('Special Characters template and two mocked generation batches preserve all 32 values.');

for (const [subtype, value, reading] of [["hiragana", "し", "shi"], ["katakana", "ツ", "tsu"]]) {
  const script = await request("GET /api/lists/:subtype/template", { params: { subtype } });
  assert.equal(script.result.items.length, 46);
  assert.equal(script.result.items.find(item => item.value === value).transcription, reading);
  for (const language of ["en", "de"]) {
    const mock = mockServer({ provider(payload) {
      const input = JSON.parse(payload.input[1].content);
      assert.equal(input.mnemonicLanguage, language);
      assert.deepEqual(input.phoneticInitials, [{ value, letterName: reading, allowedInitials: [reading[0]] }]);
      return { output_text: JSON.stringify({ items: [{ value, symbol: reading === "shi" ? "Sand" : "Tiger" }] }) };
    } });
    mock.run();
    assert.equal((await mock.request("POST", "/api/symbols/generate", { body: { subtype, values: [value], language } }).done).status, 200);
  }
}
const returnedWords = { de: { B: "Biene", Β: "Banane", "ב": "Ball", "ך": "Koffer" },
  en: { B: "Butterfly", Β: "Basket", "ב": "Boat", "ך": "Key" } };
const constrained = mockServer({ provider(payload, _options, call) {
  const { values, phoneticInitials, mnemonicLanguage, excludedSymbols } = JSON.parse(payload.input[1].content);
  assert.ok(payload.input[0].content.includes(mnemonicLanguage === "en" ? "OUTPUT LANGUAGE: ENGLISH" : "AUSGABESPRACHE: DEUTSCH"));
  assert.deepEqual(phoneticInitials.map(row => row.value), values);
  assert.ok(excludedSymbols.includes("excluded cue"));
  return { output_text: JSON.stringify({ items: values.map(value => ({
    value, symbol: call === 1 ? "Tiger" : returnedWords[mnemonicLanguage][value],
  })) }) };
} });
constrained.run();
for (const language of ["de", "en"]) {
  for (const [subtype, value, letterName, initial] of [
    ["latinUppercase", "B", language === "en" ? "Bee" : "Be", "b"],
    ["greekUppercase", "Β", "Beta", "b"],
    ["hebrew", "ב", "Bet", "b"],
  ]) {
    const result = await constrained.request("POST", "/api/symbols/generate", {
      body: { subtype, values: [value], language, excludedSymbols: ["excluded cue"] },
    }).done;
    assert.equal(result.status, 200);
    assert.equal(result.payload.items[0].symbol, returnedWords[language][value]);
    const prompt = JSON.parse(constrained.calls.at(-1).payload.input[1].content);
    assert.deepEqual(prompt.phoneticInitials, [{ value, letterName, allowedInitials: [initial] }]);
  }
}
assert.equal(constrained.calls.length, 7);
const finalKaf = await constrained.request("POST", "/api/symbols/regenerate", {
  body: { subtype: "hebrew", value: "ך", language: "en", existingSymbols: ["excluded cue"] },
}).done;
assert.equal(finalKaf.status, 200);
assert.equal(finalKaf.payload.symbol, "Key");
assert.equal((await constrained.request("POST", "/api/symbols/regenerate", {
  body: { subtype: "greekUppercase", value: "B", language: "en" },
}).done).status, 400);

const invalidInitial = mockServer({ provider(payload) {
  const { values } = JSON.parse(payload.input[1].content);
  return { output_text: JSON.stringify({ items: values.map(value => ({ value, symbol: "Tiger" })) }) };
} });
invalidInitial.run();
const rejected = await invalidInitial.request("POST", "/api/symbols/generate", {
  body: { subtype: "greekUppercase", values: ["Ω"], language: "de" },
}).done;
assert.equal(rejected.status, 502);
assert.equal(rejected.payload.code, "AI_INVALID_RESPONSE");
assert.equal(invalidInitial.calls.length, 4);
console.log("German and English phonetic prompts, subtype validation and bounded retry passed with mock generation.");
