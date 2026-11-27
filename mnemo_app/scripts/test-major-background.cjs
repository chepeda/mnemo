/** M7.2 — verify that MJ generation survives a screen unsubscribe, writes
 * persistently, and never overwrites a newer manual edit. No network needed. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const base = path.resolve(__dirname, '..');

function evaluate(file, dependencies) {
  const js = ts.transpileModule(fs.readFileSync(path.join(base, file), 'utf8'), {
    fileName: file,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, strict: true },
  }).outputText;
  const exports = {};
  const requireMock = (id) => {
    if (!(id in dependencies)) throw Error(`Unexpected dependency in ${file}: ${id}`);
    return dependencies[id];
  };
  vm.runInNewContext('(function(require,exports,AbortController,Set,Promise){'+js+'\n})', { AbortController, Set, Promise }, { filename: file })
    (requireMock, exports, AbortController, Set, Promise);
  return exports;
}
const saved = new Map();
const storage = { __esModule: true, default: {
  async getItem(key) { return saved.get(key) ?? null; },
  async setItem(key, value) { await new Promise((r) => setTimeout(r, 1)); saved.set(key, value); },
} };
const store = evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage': storage,
});
const pending = [];
const api = { requestMajorSuggestions: ({ signal, values }) => new Promise((resolve, reject) => {
  signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
  pending.push({ resolve, values });
}) };
const job = evaluate('src/services/majorGenerationJob.ts', {
  './majorApi': api,
  './majorAssignmentStorage': { loadMajorAssignment: async () => ({revision: 0, digits: Array.from({length:10}, ()=>['X'])}) },
  './majorListStorage': store,
  './listStorage': { loadStoredLists: async () => [] },
  '../utils/majorPhonetics': {
    reviewedMajorFallbacks: () => [],
    validateMajorCandidate: () => ({ status: 'verified', match: 'exact' }),
  },
});
const waitFor = async (fn) => {
  for (let n = 0; n < 100; n++) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error('Timed out waiting for job phase');
};
(async () => {
  let notificationCount = 0;
  const unsubscribe = job.subscribeMajorGenerationJob(() => { notificationCount++; });
  assert.equal(job.startMajorGenerationJob({language:'de',start:0,target:0}), true);
  assert.equal(job.startMajorGenerationJob({language:'de',start:0,target:1}), true, 'concurrent different values');
  await waitFor(() => pending.length === 2);
  unsubscribe(); // Simulate changing to a different list / unmounting MJ.
  pending.shift().resolve({ items: [{value:'0', symbol:'Haus',source:'dictionary'}], unfilled:[] });
  pending.shift().resolve({ items: [{value:'1', symbol:'Tee',source:'dictionary'}], unfilled:[] });
  await waitFor(() => job.getMajorGenerationJob().activeSingles.length === 0);
  assert.equal((await store.loadMajorList('de'))['0']?.symbol, 'Haus', 'background job persisted after screen unmount');
  assert.equal((await store.loadMajorList('de'))['1']?.symbol, 'Tee', 'both singles persisted');
  assert.ok(notificationCount >= 1);
  // A manual edit in the meantime takes precedence over a late dictionary response.
  assert.equal(job.startMajorGenerationJob({language:'de',start:0,target:1}), true);
  await waitFor(() => pending.length === 1);
  await store.updateMajorList('de', (entries) => ({...entries, '1': {
    value: '1', symbol: 'Tau', reviewed: true, assignmentRevision:0,source:'manual',
  }}));
  pending.shift().resolve({items: [{value:'1',symbol:'Tod',source:'dictionary'}], unfilled:[]});
  await waitFor(() => job.getMajorGenerationJob().activeSingles.length === 0);
  assert.equal((await store.loadMajorList('de'))['1']?.symbol, 'Tau', 'manual edit not overwritten');
  // Cancel aborts a 100-number block without affecting any other single.
  assert.equal(job.startMajorGenerationJob({language:'de',start:100,mode:'fill'}), true);
  await waitFor(() => pending.length === 1);
  job.cancelMajorGenerationJob();
  await waitFor(() => job.getMajorGenerationJob().phase === 'cancelled');
  assert.equal((await store.loadMajorList('de'))['102'], undefined, 'cancelled block untouched');
  console.log('M7.2: navigation, concurrent manual edit, cancellation tests passed.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
