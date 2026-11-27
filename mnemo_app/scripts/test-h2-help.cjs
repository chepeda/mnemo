const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const tests = [
  ['help points are only visible in help mode', () => assert.match(read('src/components/help/HelpSpot.tsx'), /if \(!isHelpMode\) return null/)],
  ['points are anchored to real components (not absolute viewport guesses)', () => {
    assert.match(read('src/components/help/HelpSpot.tsx'), /measureInWindow/);
    assert.match(read('src/components/help/HelpSpot.tsx'), /position: "absolute"/);
  }],
  ['help cards are above app content', () => {
    const layout = read('src/app/_layout.tsx');
    assert(layout.indexOf('<HelpPopover />') > layout.indexOf('</MnemoDrawer>'));
    assert.match(read('src/components/help/HelpPopover.tsx'), /StyleSheet\.absoluteFill/);
  }],
  ['card safely clamps to screen edges', () => {
    const p = read('src/components/help/HelpPopover.tsx');
    const layout = read('src/components/help/helpLayout.ts');
    assert.match(p, /getHelpCardPlacement/);
    assert.match(p, /safeBottom: insets\.bottom/);
    assert.match(layout, /bottomLimit/);
    assert.match(layout, /clamp\(/);
  }],
  ['one selected point and its coordinates are held centrally', () => {
    const ctx=read('src/context/HelpContext.tsx');
    assert.match(ctx, /selectedHelpId/);
    assert.match(ctx, /selectedPointRect/);
    assert.match(ctx, /selectHelp: \(id:/);
  }],
  ['selecting another point replaces the visible explanation', () => {
    assert.match(read('src/components/help/HelpSpot.tsx'), /selectHelp\(id, \{ x, y, width, height \}\)/);
  }],
  ['scroll closes a potentially stale information card', () => {
    assert.match(read('src/app/index.tsx'), /onScroll=\{\(\) => \{ if \(selectedHelpId\) selectHelp\(null\); \}\}/);
  }],
  ['title and category controls have a point', () => {
    assert.match(read('src/app/index.tsx'), /HelpSpot id="mode1\.title"/);
    assert.match(read('src/components/mode1/SymbolCategorySelector.tsx'), /HelpSpot id="mode1\.categories"/);
  }],
  ['all three list action controls have an independent point', () => {
    const source=read('src/components/mode1/ListGenerationControls.tsx');
    for(const id of ['mode1.generate','mode1.remaining','mode1.clear']) assert(source.includes(`HelpSpot id="${id}"`));
  }],
  ['generation and clearing cannot trigger in help mode', () => {
    const source=read('src/components/mode1/ListGenerationControls.tsx');
    assert((source.match(/disabled=\{isHelpMode \|\|/g) || []).length === 3);
  }],
  ['symbol selection cannot change in help mode', () => {
    const source=read('src/components/mode1/SymbolCategorySelector.tsx');
    assert.match(source, /disabled=\{isHelpMode\}/);
    assert.match(source, /onPress=\{isHelpMode \? undefined : onToggleExpanded\}/);
  }],
  ['all H3 German and English help explanations are included', () => {
    const source=read('src/components/help/helpTopics.ts');
    for(const id of ['mode1.title','mode1.categories','mode1.generate','mode1.remaining','mode1.clear','navigation.drawer','mode1.mnemonicField','mode1.regenerate','mode1.inheritance','mode1.addMnemonic','mode1.removeMnemonic']) assert(source.includes(`"${id}"`));
    assert((source.match(/de: \{/g) || []).length === 14);
    assert((source.match(/en: \{/g) || []).length === 14);
  }],
  ['help dots adapt to each theme palette', () => {
    const source=read('src/components/help/HelpSpot.tsx');
    assert.match(source, /useThemePalette\(\)/);
    assert.match(source, /shadowColor: helpAccent/);
    assert.match(source, /palette\.id === "warmBeige" \? palette\.action : palette\.accent/);
  }],
  ['popover can be dismissed without leaving help mode', () => {
    const source=read('src/components/help/HelpPopover.tsx');
    assert.match(source, /onPress=\{\(\) => selectHelp\(null\)\}/);
  }],
  ['H2 does not change autosave or backend', () => {
    const h2=read('src/components/help/HelpSpot.tsx') + read('src/components/help/HelpPopover.tsx') + read('src/context/HelpContext.tsx');
    assert(!/AsyncStorage|updateSettings|OPENAI_API_KEY/.test(h2));
  }],
];
let passed=0;
for(const [name, run] of tests){
  try {run(); passed++; console.log('OK ', name);}catch(e){console.error('FAIL ',name,e.message);process.exitCode=1;}
}
console.log(`H2: ${passed}/${tests.length} Prüfungen bestanden.`);
