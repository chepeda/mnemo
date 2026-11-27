/** The dormant dictionary client must not accept AI suggestions from an old server. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync(path.join(__dirname, '../src/services/majorApi.ts'), 'utf8');
const compiled = ts.transpileModule(source, { fileName:'majorApi.ts', compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
} }).outputText;
const exportsObject = {};
let requested;
const payload = { items: [
  { value:'1', symbol:'Tee', source:'dictionary', language:'de' },
  { value:'2', symbol:'AIWord', source:'ai', language:'de' },
  { value:'3', symbol:'UnknownOrigin' },
], unfilled:['4'] };
vm.runInNewContext(compiled, { exports: exportsObject, process: { env: {} },
  fetch: async (url, init) => { requested = { url, init }; return { ok: true, json: async () => payload }; },
});
(async () => {
  const result = await exportsObject.requestMajorSuggestions({ start:0, values:[1,2,3,4], language:'de', digits:[], excludedSymbols:[] });
  assert.ok(requested.url.endsWith('/api/major/generate'));
  assert.deepEqual(JSON.parse(JSON.stringify(result.items)), [payload.items[0]]);
  assert.deepEqual(JSON.parse(JSON.stringify(result.unfilled)), ['4']);
  console.log('Major: client accepts dictionary candidates only.');
})().catch(error => { console.error(error); process.exitCode = 1; });
