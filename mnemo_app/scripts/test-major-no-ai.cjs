/** Verify the local Major implementation and compatibility with existing data. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
for (const file of ['src/services/majorApi.ts', 'src/services/majorGenerationJob.ts']) {
  assert.equal(fs.existsSync(path.join(root, file)), false);
}
for (const file of ['src/app/major/list.tsx', 'src/app/major/assignment.tsx',
  'src/services/majorDefaultInitialization.ts', 'src/services/majorDefaultCatalog.ts',
  'src/services/majorManualEntry.ts', 'src/services/majorListStorage.ts',
  'src/services/majorAssignmentStorage.ts', 'src/utils/majorPhonetics.ts']) {
  assert.doesNotMatch(read(file), /\bfetch\s*\(|\bopenai\b|majorGenerationJob|requestMajorSuggestions|\/api\/major\//i);
}
const records = new Map();
const storage = { __esModule: true, default: {
  async getItem(key) { return records.get(key) ?? null; },
  async setItem(key, value) { records.set(key, value); },
} };
const code = ts.transpileModule(read('src/services/majorListStorage.ts'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const store = {};
vm.runInNewContext('(function(require,exports){' + code + '\n})', {})(id => {
  assert.equal(id, '@react-native-async-storage/async-storage');
  return storage;
}, store);
(async () => {
  const entries = {
    1: { value: '1', symbol: 'Tee', source: 'ai', reviewed: true, assignmentRevision: 1 },
    2: { value: '2', symbol: 'Henne', source: 'dictionary', reviewed: true, assignmentRevision: 1 },
  };
  await store.saveMajorList('de', entries);
  assert.deepEqual(JSON.parse(JSON.stringify(await store.loadMajorList('de'))), entries);
  await store.updateMajorList('de', previous => ({ ...previous,
    3: { value: '3', symbol: 'Heim', source: 'manual', reviewed: true, assignmentRevision: 1 },
  }));
  const saved = await store.loadMajorList('de');
  assert.equal(saved['1'].source, 'ai');
  assert.equal(saved['2'].source, 'dictionary');
  assert.equal(saved['3'].symbol, 'Heim');
  console.log('Major: local implementation and legacy entry compatibility passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
