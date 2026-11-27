/* Vor-C-Test: Theme-Synchronisierung der Web-Scrollleisten.
   Keine API-Aufrufe und keine Aenderungen an gespeicherten Listen. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const requireFromProject = createRequire(path.join(process.cwd(), 'package.json'));
const ts = requireFromProject('typescript');

const root = process.cwd();
let passed = 0;
function test(name, run) {
  run();
  passed++;
  console.log(`  OK ${passed}: ${name}`);
}
function loadTs(file, mockRequire, mockDocument) {
  const input = fs.readFileSync(path.join(root, file), 'utf8');
  const compiled = ts.transpileModule(input, {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  });
  assert.deepEqual(compiled.diagnostics || [], [], `Syntaxfehler: ${file}`);
  const module = { exports: {} };
  const factory = new Function('document', 'require', 'module', 'exports', compiled.outputText);
  factory(mockDocument, mockRequire, module, module.exports);
  return module.exports;
}
const palette = loadTs('src/theme/palette.ts', () => { throw new Error('Palette should not import runtime modules'); }, undefined);
const palettes = palette.THEME_PALETTES;
const themes = ['classic', 'classicInverted', 'nightBlue', 'warmBeige'];
const expected = {
  classic: ['#E8E8E8', '#969696', '#767676'],
  classicInverted: ['#242424', '#858585', '#A0A0A0'],
  nightBlue: ['#1D2545', '#6077B5', '#7F94CC'],
  warmBeige: ['#D9B5A2', '#A86B55', '#915642'],
};

for (const theme of themes) {
  test(`Farben ${theme}`, () => {
    const p = palettes[theme];
    assert.deepEqual([p.scrollbarTrack, p.scrollbarThumb, p.scrollbarThumbHover], expected[theme]);
    assert.notEqual(p.scrollbarThumb, p.scrollbarTrack);
    assert.notEqual(p.scrollbarThumbHover, p.scrollbarThumb);
  });
}
const storedStyles = new Map();
const dom = {
  head: { appendChild: el => { storedStyles.set(el.id, el); } },
  documentElement: { style: {
    values: {},
    setProperty(key, value) { this.values[key] = value; },
  } },
  createElement: tag => {
    assert.equal(tag, 'style');
    return { id: '', textContent: '' };
  },
  getElementById: id => storedStyles.get(id) || null,
};
const platform = { OS: 'web' };
const syncModule = loadTs('src/theme/ThemeScrollbarSync.tsx', name => {
  if (name === 'react') return { useEffect: cb => cb() };
  if (name === 'react-native') return { Platform: platform };
  if (name === './palette') return palette;
  throw new Error(`Unerwarteter Import: ${name}`);
}, dom);
const sync = syncModule.ThemeScrollbarSync;

test('Web: Stylesheet einmalig installieren', () => {
  sync({ theme: 'nightBlue' });
  sync({ theme: 'classic' });
  assert.equal(storedStyles.size, 1);
  const css = [...storedStyles.values()][0].textContent;
  assert.match(css, /\*::-webkit-scrollbar\s*\{/);
  assert.match(css, /\*::-webkit-scrollbar-thumb:hover/);
  assert.match(css, /scrollbar-color:/);
  assert.match(css, /scrollbar-width:\s*thin/);
});
for (const theme of themes) {
  test(`Web: dynamischer Wechsel zu ${theme}`, () => {
    sync({ theme });
    const vars = dom.documentElement.style.values;
    assert.equal(vars['--mnemo-scrollbar-track'], expected[theme][0]);
    assert.equal(vars['--mnemo-scrollbar-thumb'], expected[theme][1]);
    assert.equal(vars['--mnemo-scrollbar-thumb-hover'], expected[theme][2]);
  });
}
test('Native: keine DOM-Manipulation', () => {
  platform.OS = 'android';
  const previous = { ...dom.documentElement.style.values };
  sync({ theme: 'nightBlue' });
  assert.deepEqual(dom.documentElement.style.values, previous);
});
test('Provider bindet Synchronisierung zentral ein', () => {
  const source = fs.readFileSync(path.join(root, 'src/context/AppSettingsContext.tsx'), 'utf8');
  assert.match(source, /import\s*\{\s*ThemeScrollbarSync\s*\}/);
  assert.match(source, /<ThemeScrollbarSync\s+theme=\{settings\.theme\}\s*\/>/);
  assert.match(source, /\{children\}/);
});
console.log(`\nScrollleisten: ${passed} Pruefungen bestanden, 0 Fehler.`);
