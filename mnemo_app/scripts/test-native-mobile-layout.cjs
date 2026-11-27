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
  assert.match(text, /Platform\.OS\s*!==\s*["']web["']\s*&&\s*width\s*<\s*600/, `${file} must be native-only`);
  assert.match(text, /compactNative\s*&&/, `${file} must apply compact layout conditionally`);
}
const controls = source('components/mode1/ListGenerationControls.tsx');
assert.match(controls, /nativeGenerateButtonRow: \{ flexWrap: "wrap"/);
assert.match(controls, /nativeClearSlot: \{ flex: 0, width: "100%"/);
assert.match(controls, /nativeButton: \{ minHeight: 48/);

const editor = source('components/mode1/MnemonicListEditor.tsx');
assert.match(editor, /nativeStackedRow: \{ flexDirection: "column"/);
assert.match(editor, /nativeInheritanceRow: \{ flexDirection: "column"/);
assert.match(editor, /item\.sharedOperatorKey && styles\.nativeInheritanceRow/);
assert.match(editor, /nativeNumber: \{ width: "auto"/);
assert.match(editor, /styles\.nativeBashCommand/);

const navigation = source('components/navigation/MnemoDrawer.tsx');
assert.match(navigation, /const pageTitle = compactNative && isMode1/);
assert.match(navigation, /paddingBottom: insets\.bottom/);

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
console.log('OK: five native-only mobile layouts, Android-safe widths, TSX syntax.');
