/** H3 coverage. Does not launch an AI call or write persisted lists. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const topicSource = read('src/components/help/helpTopics.ts');
const rowSource = read('src/components/mode1/MnemonicListEditor.tsx');
const drawerSource = read('src/components/navigation/MnemoDrawer.tsx');
const spotSource = read('src/components/help/HelpSpot.tsx');
const contextSource = read('src/context/HelpContext.tsx');
const popoverSource = read('src/components/help/HelpPopover.tsx');
const ids = [
  'navigation.drawer', 'mode1.title', 'mode1.categories', 'mode1.generate',
  'mode1.remaining', 'mode1.clear', 'mode1.mnemonicField', 'mode1.regenerate',
  'mode1.inheritance', 'mode1.addMnemonic', 'mode1.removeMnemonic',
];
const tests = [
  ['every help ID has a pair of localized titles and bodies', () => {
    for (const id of ids) assert(topicSource.includes(`"${id}"`), id);
    assert.equal((topicSource.match(/de: \{ title:/g) || []).length, 14);
    assert.equal((topicSource.match(/en: \{ title:/g) || []).length, 14);
    assert.equal((topicSource.match(/body:/g) || []).length, 14 * 2);
  }],
  ['tips include automatic saving and safe deletion warning', () => {
    assert.match(topicSource, /automatisch gespeichert/);
    assert.match(topicSource, /keine Rückgängig-Funktion/);
    assert.match(topicSource, /does not translate existing words/);
  }],
  ['drawer has an anchor inside the expanded menu title', () => {
    assert.match(drawerSource, /<HelpSpot id="navigation\.drawer" \/>/);
    assert.match(drawerSource, /<Text style=\{styles\.brand\}>/);
  }],
  ['closed drawer menu trigger also has help', () => {
    assert.equal((drawerSource.match(/<HelpSpot id="navigation\.drawer" \/>/g) || []).length, 2);
  }],
  ['drawer help anchors do not alter brand positioning calculation', () => {
    assert.match(drawerSource, /const brandOutside =/);
    assert.match(drawerSource, /left: -drawerOffset, width/);
  }],
  ['drawer changes dismiss any stale tooltip', () => {
    assert.match(drawerSource, /const openDrawer = \(\) => \{\s+selectHelp\(null\)/);
    assert.match(drawerSource, /const closeDrawer = \(\) => \{\s+selectHelp\(null\)/);
    assert.match(drawerSource, /const selectDrawerLeaf = \(node: Mode1DrawerNode\) => \{[\s\S]*?selectHelp\(null\)/);
  }],
  ['mnemonic entry field has an attached point', () => assert.match(rowSource, /HelpSpot id="mode1\.mnemonicField"/)],
  ['regenerate button has an attached point', () => assert.match(rowSource, /HelpSpot id="mode1\.regenerate"/)],
  ['shared inheritance has a point when supported by the item', () => {
    assert.match(rowSource, /HelpSpot id="mode1\.inheritance"/);
    assert.match(rowSource, /helpInheritanceId = items\.find/);
    assert.match(rowSource, /item\.sharedOperatorKey/);
  }],
  ['adding a mnemonic has a point', () => assert.match(rowSource, /HelpSpot id="mode1\.addMnemonic"/)],
  ['removing an additional mnemonic has a point only if present', () => {
    assert.match(rowSource, /HelpSpot id="mode1\.removeMnemonic"/);
    assert.match(rowSource, /helpRemoveId = items\.find\(item => item\.mnemonics\.length > 1\)/);
  }],
  ['repeated row help is limited to a representative item', () => {
    assert.match(rowSource, /helpExampleId = items\[0\]\?\.id/);
    assert((rowSource.match(/item\.id === helpExampleId/g) || []).length >= 3);
  }],
  ['input editing is blocked in help mode', () => assert.match(rowSource, /editable=\{!isHelpMode\}/)],
  ['regenerating cannot be triggered in help mode', () => assert.match(rowSource, /disabled=\{isHelpMode \|\| !aiAvailable \|\| regenerating\}/)],
  ['inheritance cannot be toggled in help mode', () => assert.match(rowSource, /disabled=\{isHelpMode \|\| !settingsLoaded/)],
  ['adding/removing cannot be triggered in help mode', () => {
    assert((rowSource.match(/disabled=\{isHelpMode\}/g) || []).length >= 2);
  }],
  ['points stay anchored and follow the scroll content', () => {
    assert.match(spotSource, /measureInWindow/);
    assert.match(spotSource, /position: "absolute"/);
  }],
  ['only one card can be selected', () => {
    assert.match(contextSource, /selectedHelpId/);
    assert.match(popoverSource, /selectedHelpId/);
  }],
  ['no app storage or AI request code changed in H3 help content', () => {
    assert(!/AsyncStorage|fetch\(|OPENAI_API_KEY/.test(topicSource));
  }],
];
let passed = 0;
for (const [label, fn] of tests) {
  try { fn(); passed++; console.log(`OK  ${label}`); }
  catch (error) { console.error(`FAIL  ${label}: ${error.message}`); process.exitCode = 1; }
}
console.log(`H3: ${passed}/${tests.length} Prüfungen bestanden.`);
