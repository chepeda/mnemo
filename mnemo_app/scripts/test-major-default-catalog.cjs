/* M7.14: dependency-free Node 22+ checks of the review-only catalog and planner.
   node --experimental-strip-types scripts/test-major-default-catalog.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { planMajorDefaultImport, planMajorDefaultImportAll, MAJOR_DEFAULT_CATALOG_VERSION,
  MAJOR_DEFAULT_CATALOG_STATE, isDefaultMajorAssignment } =
  require('../src/services/majorDefaultCatalog.ts');
const data = require('../src/data/majorDefaultCatalogData.js');

assert.equal(MAJOR_DEFAULT_CATALOG_STATE, 'QUALITY_REVIEW_ONLY_EDITABLE_DEFAULT');
assert.equal(MAJOR_DEFAULT_CATALOG_VERSION, data.catalogVersion);
assert.equal(data.entries.length, 1000);
assert.deepEqual(data.entries.map(entry => entry[0]), Array.from({length:1000}, (_,i)=>i));
assert.equal(data.entries.filter(row => row[1] === 'single').length,982);
assert.equal(data.entries.filter(row => row[1] === 'two_word_reserve').length,18);
assert.equal(data.entries[22][2], 'Nonne');
assert.equal(data.entries[333][1], 'two_word_reserve');
assert.equal(data.entries[333][3][0],33);
assert.equal(data.entries[333][4][0],3);

const options = (start, current = {}, blockedWords = new Set(), allowEnglish = true) => ({
  start, current, blockedWords, allowEnglish, deAssignmentRevision:9, enAssignmentRevision:2,
});
const first = planMajorDefaultImport(options(0));
assert.equal(first.added, 100, 'all 0–99 proposals can be imported with English fallback');
assert.equal(first.entries['22'].symbol, 'Nonne');
assert.equal(first.entries['22'].source, 'default');
assert.equal(first.entries['22'].reviewed, false);
assert.equal(first.entries['23'].wordLanguage, 'en');
const repeated = planMajorDefaultImport(options(0, first.entries));
assert.equal(repeated.added, 0, 'reimport must be idempotent');
assert.equal(repeated.skippedExisting, 100);
const manual = { ...first.entries, '22': {
  value:'22', symbol:'Meine Nonne', reviewed:true, assignmentRevision:9, source:'manual', wordLanguage:'de',
}};
assert.equal(planMajorDefaultImport(options(0,manual)).entries['22'].symbol,'Meine Nonne',
  'an existing personal edit must win');
const noEnglish = planMajorDefaultImport(options(0,{},new Set(),false));
assert.ok(noEnglish.added < 100 && noEnglish.skippedLanguage > 0,
  'English fallback disabled must exclude English proposals');
const conflict = planMajorDefaultImport(options(0,{},new Set(['nonne'])));
assert.ok(!conflict.entries['22'], 'ordinary number symbols must be protected');
assert.ok(conflict.skippedConflict > 0);
const reserve = planMajorDefaultImport(options(300));
assert.equal(reserve.entries['333'].kind, 'two_word_reserve');
assert.deepEqual(reserve.entries['333'].parts.map(part => part.value), [33,3]);
assert.equal(reserve.entries['333'].symbol, 'Mumie + Oma');
assert.equal(reserve.entries['333'].reviewed, false);
const deWithFallback = Array.from({length:10},(_,i) => [String(i)]);
assert.ok(isDefaultMajorAssignment(deWithFallback,deWithFallback));
assert.ok(!isDefaultMajorAssignment(deWithFallback,
  deWithFallback.map((row,i)=>i===1?['changed']:row)));
for (const bad of [-1, 1, 1000]) assert.throws(()=>planMajorDefaultImport(options(bad)),RangeError);

const ui = fs.readFileSync(path.join(__dirname,'../src/app/major/list.tsx'),'utf8');
const store = fs.readFileSync(path.join(__dirname,'../src/services/majorListStorage.ts'),'utf8');
assert.match(ui,/initializeMajorDefaultsOnce\(/, 'default list is initialized without a generation click');
assert.doesNotMatch(ui,/startMajorGenerationJob|major\.listNew|mode1\.fillRemaining/, 'MJ screen must not offer AI generation');
assert.match(ui,/loadMajorAssignment\("en"\)/, 'English assignment must be checked');
assert.match(ui,/updateMajorList\(/, 'existing serialized updates remain in the editor');
assert.match(store,/Invalid saved MJ two-word reserve/, 'reserves are structurally validated on loading');
const all = planMajorDefaultImportAll({current:{},blockedWords:new Set(),allowEnglish:true,deAssignmentRevision:9,enAssignmentRevision:2});
assert.equal(all.added,1000,'DE+EN default must span 1,000 numbers');
assert.equal(all.reserved,18);
console.log('M7.15: catalogue, personal-entry precedence, 1,000 defaults, manual-only UI and reserves passed.');
