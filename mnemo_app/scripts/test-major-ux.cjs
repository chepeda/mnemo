/** M7.1 UI contract smoke tests. These check source wiring; test real interactions in Expo. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const assignment = read('src/app/major/assignment.tsx');
const list = read('src/app/major/list.tsx');
const api = read('src/services/majorApi.ts');
const server = fs.readFileSync(path.join(__dirname, '..', '..', 'mnemo_server', 'index.js'), 'utf8');
const translations = read('src/i18n/translations.ts');

assert.match(assignment, /majorSystemLanguage: chosen/);
assert.match(assignment, /queueSave\(/);
assert.match(assignment, /setTimeout\(\(\) => flushAssignment\(language\), 700\)/);
assert.doesNotMatch(assignment, /t\("common\.save"\)/);
assert.match(list, /setTimeout\(commitDrafts, 700\)/);
assert.match(list, /onChangeText=\{\(text\) => onEdit\(value, text\)\}/);
assert.doesNotMatch(list, /t\("common\.save"\)/);
assert.match(list, /setConfirmRestore\(true\)/);
assert.match(list, /t\("major\.catalogRestoreConfirm"/);
assert.doesNotMatch(list, /subscribeMajorGenerationJob/);
assert.match(list, /t\("major\.listWordPlaceholder"\)/);
assert.doesNotMatch(list, /onConfirm=/);
assert.doesNotMatch(list, /major\.listReview/);
assert.doesNotMatch(list, /rowHeading/);
const job = read('src/services/majorGenerationJob.ts');
assert.match(job, /updateMajorList/);
assert.match(job, /cancelMajorGenerationJob/);
assert.match(api, /signal, \.\.\.payload/);
const majorRoute = server.slice(server.indexOf('app.post("/api/major/generate"'), server.indexOf('// HEALTH CHECK'));
assert.match(majorRoute, /findMajorDictionaryCandidatePools/);
assert.doesNotMatch(majorRoute, /openai\.|askAIForMajorSuggestions|res\.on\("close"/);
assert.match(job, /blockController\?\.abort\(\)/);
for (const key of ['major.catalogRestoreButton', 'major.listHelp', 'major.assignmentLanguageSelect']) {
  assert.equal(translations.split('"' + key + '"').length - 1, 2, `DE + EN: ${key}`);
}
console.log('M7.1: UI contract tests passed.');
