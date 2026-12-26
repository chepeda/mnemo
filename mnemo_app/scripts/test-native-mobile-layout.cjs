const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const source = (file) => fs.readFileSync(path.join(root, 'src', file), 'utf8');

const files = [
  'app/index.tsx',
  'components/mode1/ListGenerationControls.tsx',
  'components/mode1/MnemonicListEditor.tsx',
  'components/navigation/MnemoDrawer.tsx',
  'components/help/FloatingHelpButton.tsx',
];

for (const file of files) {
  const text = source(file);
  assert.match(text, /isPhoneLayout\(viewport\)/, file);
  assert.match(text, /compactPhone\s*&&/, `${file} must apply compact layout conditionally`);
}
const controls = source('components/mode1/ListGenerationControls.tsx');
assert.match(controls, /nativeGenerateButtonRow: \{ flexWrap: "wrap"/);
assert.match(controls, /nativeClearSlot: \{ flexBasis: "100%"/);
assert.match(controls, /nativeButton: \{ minHeight: 48/);

const editor = source('components/mode1/MnemonicListEditor.tsx');
assert.match(editor, /nativeStackedRow: \{ flexDirection: "column"/);
assert.match(editor, /nativeInheritanceRow: \{ flexDirection: "column"/);
assert.match(editor, /item\.sharedOperatorKey && styles\.nativeInheritanceRow/);
assert.match(editor, /nativeNumber: \{ width: "auto"/);
assert.match(editor, /styles\.nativeBashCommand/);

const navigation = source('components/navigation/MnemoDrawer.tsx');
assert.match(navigation, /const pageTitle = compactPhone && \(isMode1 \|\| isTraining\)/);
assert.match(navigation, /paddingRight: insets\.right/);
assert.match(navigation, /compactPhone && <Text style=\{\[styles\.headerBrand, styles\.nativeBrand\]\}>Mnemo/);
assert.match(navigation, /!compactPhone && <View[\s\S]*styles\.headerBrandRail/);
const help = source(files[4]);
assert.match(help, /position: "relative"[\s\S]*paddingRight: insets\.right[\s\S]*paddingBottom: insets\.bottom/);
assert.match(help, /visualViewport/);
assert.match(controls, /nativeGenerateSlot: \{ flexBasis: 0, flexGrow: 1/);
assert.match(controls, /stackButtons && styles\.stackedSlot/);
const { isPhoneLayout } = require('../src/utils/phoneLayout.ts');
for (const width of [320,360,375,390,412,430,480,599,600,768,1024,1280,1440]) {
  assert.equal(isPhoneLayout({width,height:900}),width < 600);
}
assert.ok(isPhoneLayout({width:844,height:390}));
assert.ok(!isPhoneLayout({width:1024,height:768}));

// Also check TSX syntax independently of Expo / React Native packages.
let ts;
try { ts = require('typescript'); } catch { /* TypeScript can be checked via npx tsc instead. */ }
if (ts) for (const file of files) {
  const text = source(file);
  const result = ts.transpileModule(text, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `${file}: ${errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText, ' ')).join('; ')}`);
}
console.log('OK: shared phone layouts, Android-safe widths, TSX syntax.');
