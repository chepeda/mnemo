/** H1 checks: no UI or persisted list data is modified by this script. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const layout = read('src/app/_layout.tsx');
const provider = read('src/context/HelpContext.tsx');
const button = read('src/components/help/FloatingHelpButton.tsx');
const i18n = read('src/i18n/translations.ts');
const palette = read('src/theme/palette.ts');
const tests = [
  ['HelpProvider surrounds Drawer and floating button', () => {
    assert(layout.indexOf('<HelpProvider>') < layout.indexOf('<MnemoDrawer>'));
    assert(layout.indexOf('<HelpProvider>') < layout.indexOf('<FloatingHelpButton />'));
    assert(layout.indexOf('</MnemoDrawer>') < layout.indexOf('<FloatingHelpButton />'));
  }],
  ['Button is outside scrolling lists and drawer navigation', () => {
    assert(!read('src/components/navigation/MnemoDrawer.tsx').includes('FloatingHelpButton'));
    assert(!read('src/app/index.tsx').includes('FloatingHelpButton'));
  }],
  ['Help starts turned off', () => assert.match(provider, /useState\(false\)/)],
  ['Help is toggled on/off without app settings changes', () => {
    assert.match(provider, /setIsHelpMode\(\(current\) => !current\)/);
    assert(!/AsyncStorage|saveAppSettings|updateSettings/.test(provider));
  }],
  ['Closing help clears its selected information point', () => {
    assert.match(provider, /const closeHelp/);
    assert.match(provider, /setSelectedHelpId\(null\)/);
  }],
  ['Pressing floating button invokes help toggle', () => assert.match(button, /onPress=\{toggleHelp\}/)],
  ['Button shows ? or × when toggled', () => assert.match(button, /isHelpMode \? "×" : "\?"/)],
  ['Button is anchored at screen bottom right incl safe areas', () => {
    assert.match(button, /position: "absolute"/);
    assert.match(button, /const compactNative = Platform\.OS !== "web" && width < 600/);
    assert.match(button, /compactNative && styles\.nativeButton/);
    assert.match(button, /nativeButton: \{ width: 44, height: 44, borderRadius: 22 \}/);
    assert.match(button, /right: insets\.right \+ \(compactNative \? 12 : 18\)/);
    assert.match(button, /bottom: insets\.bottom \+ \(compactNative \? 12 : 18\)/);
  }],
  ['Button takes action and text colors from active theme', () => {
    assert.match(button, /useThemePalette\(\)/);
    assert.match(button, /backgroundColor: palette\.action/);
    assert.match(button, /color: palette\.actionText/);
  }],
  ['All four themes supply the primary button colors', () => {
    for (const key of ['classic:', 'classicInverted:', 'nightBlue:', 'warmBeige:']) assert(palette.includes(key));
  }],
  ['German labels exist', () => {
    assert.match(i18n, /"help\.open": "Hilfemodus aktivieren"/);
    assert.match(i18n, /"help\.close": "Hilfemodus beenden"/);
  }],
  ['English labels exist', () => {
    assert.match(i18n, /"help\.open": "Enable help mode"/);
    assert.match(i18n, /"help\.close": "Exit help mode"/);
  }],
  ['H1 notice explains points come in H2', () => {
    assert.match(button, /t\("help\.activeNotice"\)/);
  }],
];
let passed = 0;
for (const [name, fn] of tests) {
  try { fn(); passed++; console.log('OK ', name); }
  catch (e) { console.error('FAIL', name, e.message); process.exitCode = 1; }
}
console.log(`H1: ${passed}/${tests.length} Prüfungen bestanden.`);
