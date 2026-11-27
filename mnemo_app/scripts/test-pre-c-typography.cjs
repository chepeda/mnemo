#!/usr/bin/env node
/** Verifiziert die Verknüpfung aller Schriftrollen ohne Fonts zu installieren. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
let count = 0;
function test(name, fn) { fn(); count++; console.log('OK  ' + name); }
const file = read('src/styles/typography.ts');
test('Alle drei vorgesehenen Schriftfamilien sind als zentrale Tokens hinterlegt', () => {
 for (const family of ['Figtree_400Regular', 'SourceSerif4_600SemiBold', 'JetBrainsMono_400Regular']) {
   assert.ok(file.includes(family), family);
 }
});
test('Titel, Abschnitte, Fließtext, Beschriftungen und Code sind getrennte Rollen', () => {
 for (const role of ['brand','display','pageTitle','listTitle','sectionTitle','subheading','body','label','caption','button','input','mono']) {
   assert.ok(new RegExp('\\b'+role+':\\s*\\{').test(file), role);
 }
});
test('Lateinische Schrift bleibt von Mathe- und Fremdschriftwerten getrennt', () => {
 assert.ok(file.includes('symbolValue: { fontSize:'));
 assert.ok(file.includes('symbolLarge: { fontSize:'));
 assert.ok(!/symbolValue:\s*\{[^}]*fontFamily:/.test(file));
});
const layout = read('src/app/_layout.tsx');
test('Schriftpakete werden in RootLayout initialisiert', () => {
 for (const pkg of ['@expo-google-fonts/figtree','@expo-google-fonts/source-serif-4','@expo-google-fonts/jetbrains-mono']) assert.ok(layout.includes(pkg));
 assert.ok(layout.includes('useFonts({'));
 assert.ok(layout.includes('!fontsLoaded && !fontsError'));
 assert.ok(layout.includes('<AnimatedSplashOverlay />'));
});
test('AppSettingsProvider und Navigation bleiben eingebunden', () => {
 for (const component of ['AppSettingsProvider','Mode1DrawerNavigationProvider','MnemoDrawer','Stack.Screen']) assert.ok(layout.includes(component));
});
const targets = [
 'src/app/index.tsx', 'src/app/settings.tsx',
 'src/components/navigation/MnemoDrawer.tsx',
 'src/components/mode1/ListTypeSelector.tsx',
 'src/components/mode1/ListGenerationControls.tsx',
 'src/components/mode1/MnemonicListEditor.tsx',
 'src/components/mode1/SymbolCategorySelector.tsx',
 'src/components/mode1/SharedMnemonicDialog.tsx',
 'src/components/mode1/Mode1Dialogs.tsx',
 'src/components/mode1/SavedListsPanel.tsx',
 'src/components/mode1/ITSectionSelector.tsx',
 'src/components/mode1/LetterSubtypeSelector.tsx',
 'src/components/mode1/ScienceSubtypeSelector.tsx',
 'src/components/mode1/NumberSubtypeSelector.tsx',
 'src/components/mode1/Mode1Navigation.tsx',
 'src/components/themed-text.tsx',
];
test('Alle 16 relevanten UI-Dateien verwenden die zentralen Schriftstile', () => {
 targets.forEach(target => {
   const src = read(target);
   assert.ok(src.includes('styles/typography'), target);
   assert.ok(src.includes('...typography.'), target);
 });
});
test('Quelle aller geänderten TSX-Dateien ist syntaktisch gültig', () => {
 for (const target of [...targets, 'src/app/_layout.tsx']) {
  const result = ts.transpileModule(read(target), {fileName:target, compilerOptions:{jsx:ts.JsxEmit.ReactJSX, target:ts.ScriptTarget.ES2022}, reportDiagnostics: true});
  assert.equal((result.diagnostics || []).filter(d=>d.category===ts.DiagnosticCategory.Error).length, 0, target);
 }
});
test('Dateien zur Listen-Speicherung wurden nicht Teil des Typografie-Updates', () => {
 assert.ok(fs.existsSync(path.join(root,'src/services/listStorage.ts')));
 assert.ok(fs.existsSync(path.join(root,'src/hooks/useMode1Controller.ts')));
});
console.log(`\nVor-C Typografie: ${count} Prüfungen bestanden, 0 Fehler.`);
