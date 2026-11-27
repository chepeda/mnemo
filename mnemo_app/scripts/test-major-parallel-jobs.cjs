/** M7.2.4: simultaneous per-number New requests and one exclusive 100er job. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function evaluate(file, dependencies) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    fileName: file,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, strict: true },
  }).outputText;
  const exports = {};
  const mock = (id) => {
    if (!(id in dependencies)) throw new Error(`Unexpected dependency in ${file}: ${id}`);
    return dependencies[id];
  };
  vm.runInNewContext('(function(require,exports,AbortController,Set,Promise,Map){'+js+'\n})',
    { AbortController, Set, Promise, Map }, { filename: file })
    (mock, exports, AbortController, Set, Promise, Map);
  return exports;
}
const data = new Map();
const storage = { __esModule: true, default: {
  async getItem(key) { return data.get(key) ?? null; },
  async setItem(key, value) { data.set(key, value); },
} };
const store = evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage': storage,
});
const pending = [];
const api = { requestMajorSuggestions: ({ signal, language, start, values }) => new Promise((resolve, reject) => {
  signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  pending.push({ language, start, values, resolve });
}) };
const job = evaluate('src/services/majorGenerationJob.ts', {
  './majorApi': api,
  './majorAssignmentStorage': { loadMajorAssignment: async () => ({
    revision: 0, digits: Array.from({length:10}, () => ['X']),
  }) },
  './majorListStorage': store,
  './listStorage': { loadStoredLists: async () => [] },
  '../utils/majorPhonetics': {
    reviewedMajorFallbacks: () => [],
    validateMajorCandidate: () => ({ status: 'verified', match: 'exact' }),
  },
});
const waitFor = async (fn) => {
  for (let i = 0; i < 200; i++) {
    if (fn()) return;
    await new Promise(r => setTimeout(r, 10));
  }
  throw Error('M7.2.4 timed out');
};
const take = (number) => {
  const index = pending.findIndex((p) => p.values.length === 1 && p.values[0] === number);
  assert.notEqual(index, -1, `Missing pending single ${number}`);
  return pending.splice(index, 1)[0];
};
const entry = (number, symbol) => ({
  value: String(number), symbol, source: 'manual', reviewed: true, assignmentRevision: 0,
});
(async () => {
  const notifications = [];
  const unsubscribe = job.subscribeMajorGenerationJob((state) => notifications.push(state));
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 0, target: 0 }), true);
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 0, target: 1 }), true);
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 100, target: 102 }), true);
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 0, target: 0 }), false, 'double click same New');
  assert.equal(job.getMajorGenerationJob().activeSingles.length, 3, 'independent spinners');
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 0, mode: 'regenerate' }), false,
    'do not overlap active single in this block');
  await waitFor(() => pending.length === 3);

  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 300, mode: 'fill' }), true);
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 400, mode: 'fill' }), false,
    'never two active 100er jobs');
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 300, target: 304 }), false,
    'single New cannot compete with active block for same number');
  assert.equal(job.startMajorGenerationJob({ language: 'de', start: 200, target: 201 }), true,
    'New in a different 100er remains available');
  await waitFor(() => pending.length === 5);
  assert.equal(job.getMajorGenerationJob().phase, 'running', 'block phase stays running');

  // A late dictionary result must not replace a manual edit made in another block.
  await store.updateMajorList('de', (latest) => ({ ...latest, '1': entry(1, 'Manuell') }));
  take(0).resolve({ items: [{value:'0',symbol:'Haus',source:'dictionary'}], unfilled:[] });
  take(1).resolve({ items: [{value:'1',symbol:'Tod',source:'dictionary'}], unfilled:[] });
  take(102).resolve({ items: [{value:'102',symbol:'Tasse',source:'dictionary'}], unfilled:[] });
  await waitFor(() => job.getMajorGenerationJob().activeSingles.length === 1);
  let stored = await store.loadMajorList('de');
  assert.equal(stored['0'].symbol, 'Haus');
  assert.equal(stored['1'].symbol, 'Manuell');
  assert.equal(stored['102'].symbol, 'Tasse');
  assert.equal(job.getMajorGenerationJob().phase, 'running', 'block continues after singles complete');

  const block = pending.find(p => p.values.length === 100 && p.start === 300);
  assert.ok(block);
  // Changing 304 while the block is generating must win over the late dictionary result.
  await store.updateMajorList('de', (latest) => ({ ...latest, '304': entry(304, 'Eingabe') }));
  block.resolve({ items: [
    {value:'304',symbol:'NichtUeberschreiben',source:'dictionary'}, {value:'305',symbol:'Behalten',source:'dictionary'},
  ], unfilled: [] });
  await waitFor(() => job.getMajorGenerationJob().phase === 'completed');
  stored = await store.loadMajorList('de');
  assert.equal(stored['304'].symbol, 'Eingabe');
  assert.equal(stored['305'].symbol, 'Behalten');
  assert.equal(job.getMajorGenerationJob().activeSingles.length, 1,
    'unrelated single not cancelled by completing block');

  // Another 100er can start while a single in a different block is loading.
  assert.equal(job.startMajorGenerationJob({language:'de',start:400,mode:'fill'}), true);
  await waitFor(() => pending.some(p => p.start === 400 && p.values.length === 100));
  job.cancelMajorGenerationJob();
  await waitFor(() => job.getMajorGenerationJob().phase === 'cancelled');
  assert.equal(job.getMajorGenerationJob().activeSingles.length, 1,
    'cancelling a block leaves independent New request alive');
  take(201).resolve({ items: [{value:'201',symbol:'Eule',source:'dictionary'}], unfilled:[] });
  await waitFor(() => job.getMajorGenerationJob().activeSingles.length === 0);
  stored = await store.loadMajorList('de');
  assert.equal(stored['201'].symbol, 'Eule');
  assert.ok(notifications.some(s => s.activeSingles.length >= 3));
  assert.ok(notifications.some(s => s.lastSingleResult?.phase === 'completed'));
  unsubscribe();

  const ui = fs.readFileSync(path.join(root, 'src/app/major/list.tsx'), 'utf8');
  assert.doesNotMatch(ui,/generationJob|regenerateDisabled|startMajorGenerationJob/,
    'MJ editor now uses fixed defaults and manual editing only');
  assert.match(ui,/draftsInBlock/);
  console.log('M7.15: legacy parallel-job regression and manual-only MJ UI passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
