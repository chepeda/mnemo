/** Mnemo: Beim Neuladen sind Drawer und Symbol-Typen zugeklappt. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const drawer = fs.readFileSync(path.join(root, 'src/components/navigation/MnemoDrawer.tsx'), 'utf8');
const editor = fs.readFileSync(path.join(root, 'src/app/index.tsx'), 'utf8');
let count = 0;
const test = (name, fn) => { fn(); count++; console.log(`OK: ${name}`); };
test('Desktop-Drawer startet zugeklappt', () => {
 assert.match(drawer, /const \[desktopExpanded, setDesktopExpanded\] = useState\(false\)/);
});
test('Mobil-Drawer bleibt beim Start geschlossen', () => {
 assert.match(drawer, /const \[mobileOpen, setMobileOpen\] = useState\(false\)/);
});
test('Drawer bleibt manuell auf- und zuklappbar', () => {
 assert.match(drawer, /setDesktopExpanded\(true\)/);
 assert.match(drawer, /setDesktopExpanded\(false\)/);
});
test('Verfügbare Symboltypen starten zugeklappt', () => {
 assert.match(editor, /const \[symbolTypesExpanded, setSymbolTypesExpanded\] = useState\(false\)/);
});
test('Symbol-Typen bleiben interaktiv aufklappbar', () => {
 assert.match(editor, /expanded=\{symbolTypesExpanded\}/);
 assert.match(editor, /onToggleExpanded=\{\(\) => setSymbolTypesExpanded\(current => !current\)\}/);
});
test('Die zuletzt korrigierte Mnemo-Header-Position bleibt unangetastet', () => {
 assert.match(drawer, /left: -drawerOffset, width/);
 assert.match(drawer, /brandOutside = isDesktop && width >= 1200/);
 assert.match(drawer, /\{t\("navigation\.menu"\)\}/);
});
test('Listen, Vererbung und Autospeicherung werden nicht verändert', () => {
 assert.match(editor, /useMode1Controller\(request\s*\?\?\s*active\)/);
 assert.match(editor, /onToggle=\{\s*toggleCategory\s*\}/);
});
console.log(`\nStart zugeklappt: ${count} Tests bestanden.`);
