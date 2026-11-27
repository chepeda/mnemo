/**
 * Mnemo A7 – Wiederholbare Tests der existierenden Vererbungs-/Speicherlogik.
 * Keine Schreibzugriffe auf App-Quellcode, AsyncStorage, Nutzerlisten oder Server.
 * Aufruf aus Projektwurzel: node scripts/test-a7-inheritance.cjs
 */
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = process.cwd();
for (const file of [
  'src/utils/inheritanceMode.ts',
  'src/utils/mode1ListHelpers.ts',
  'src/services/mode1SaveService.ts',
]) {
  if (!fs.existsSync(path.join(root, file))) {
    console.error(`Projektdatei nicht gefunden: ${file}`);
    console.error('Bitte zuerst im Verzeichnis mnemo_app starten.');
    process.exit(1);
  }
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mnemo-a7-'));
let passes = 0;
let failures = 0;
function test(name, fn) {
  try { fn(); passes++; console.log(`  OK  ${name}`); }
  catch (err) { failures++; console.error(`  FEHLER  ${name}\n     ${err.stack || err}`); }
}
function item(id, key, symbol, individual) {
  const row = { id, value: id, mnemonics: Array.isArray(symbol) ? [...symbol] : [symbol] };
  if (key !== null) row.sharedOperatorKey = key;
  if (individual !== undefined) row.sharedInheritanceEnabled = individual;
  return row;
}
function list(id, entries, subtype = 'mathematicalSymbols') {
  return { id, name: id, listType: 'science', subtype, createdAt: '2026-11-01T00:00:00.000Z', items: entries };
}
function symbolOf(lists, listId, itemId) {
  return lists.find(l => l.id === listId).items.find(i => i.id === itemId).mnemonics;
}
function flagOf(lists, listId, itemId) {
  return lists.find(l => l.id === listId).items.find(i => i.id === itemId).sharedInheritanceEnabled;
}

try {
  let localTsc = null;
  try { localTsc = require.resolve('typescript/bin/tsc'); } catch (_) {}
  const args = [
    '--module', 'commonjs', '--target', 'es2020', '--strict', '--skipLibCheck',
    '--rootDir', 'src', '--outDir', tmp,
    'src/utils/inheritanceMode.ts',
    'src/utils/mode1ListHelpers.ts',
    'src/services/mode1SaveService.ts',
  ];
  const compile = (compileArgs) => localTsc
    ? cp.spawnSync(process.execPath, [localTsc, ...compileArgs], { cwd: root, encoding: 'utf8' })
    : cp.spawnSync(process.platform === 'win32' ? 'tsc.cmd' : 'tsc', compileArgs, { cwd: root, encoding: 'utf8' });
  let result = compile(args);
  // TypeScript 6 requires --ignoreConfig when explicit source files are passed.
  // TypeScript 5 doesn't recognize this option, so retry only if TS5112 occurs.
  if (result.status !== 0 && /TS5112/.test(`${result.stdout || ''}\n${result.stderr || ''}`)) {
    result = compile(['--ignoreConfig', ...args]);
  }
  if (result.error || result.status !== 0) {
    console.error('TypeScript-Kompilierung der Testmodule fehlgeschlagen.');
    console.error(result.error || result.stdout || result.stderr || `Exit ${result.status}`);
    process.exitCode = 1;
  } else {
    const { resolveInheritanceEnabled: effective, isSharedInheritanceEnabled: shared, canChangeIndividualInheritance: canChange } = require(path.join(tmp, 'utils/inheritanceMode.js'));
    const { getSharedOperatorMnemonics: getSource, inheritSharedOperatorMnemonics: inherit, synchronizeSharedOperators: sync } = require(path.join(tmp, 'utils/mode1ListHelpers.js'));
    const { buildSavedListsAfterSave: save } = require(path.join(tmp, 'services/mode1SaveService.js'));

    console.log('\nA7: Modus- und Einzelregeln');
    for (const flag of [undefined, true, false]) {
      test(`custom mit Einzelwert ${String(flag)}`, () => assert.equal(effective('custom', flag), flag !== false));
      test(`allOn mit Einzelwert ${String(flag)}`, () => assert.equal(effective('allOn', flag), true));
      test(`allOff mit Einzelwert ${String(flag)}`, () => assert.equal(effective('allOff', flag), false));
    }
    test('Individuelle Schalter nur bei custom bedienbar', () => {
      assert.equal(canChange('custom'), true);
      assert.equal(canChange('allOn'), false);
      assert.equal(canChange('allOff'), false);
    });
    test('Ohne gemeinsamen Schlüssel gibt es keine Vererbung', () => assert.equal(shared(item('x', null, 'Wolf'), 'allOn'), false));
    test('Mit gemeinsamem Schlüssel folgt die Anzeige allOff/allOn', () => {
      assert.equal(shared(item('x', 'addition', 'Wolf', true), 'allOff'), false);
      assert.equal(shared(item('x', 'addition', 'Wolf', false), 'allOn'), true);
    });

    const sourceTrue = list('Mathe', [item('plus-mathe', 'addition', 'Pyramide', true)]);
    const sourceFalse = list('Mathe', [item('plus-mathe', 'addition', 'Pyramide', false)]);
    const targetTrue = item('plus-it', 'addition', 'Tiger', true);
    const targetFalse = item('plus-it', 'addition', 'Tiger', false);
    const otherKey = item('minus-it', 'subtraction', 'Sonne', true);

    console.log('\nA7: Übernahme aus anderen Listen');
    test('allOff: keine Quelle verfügbar', () => assert.equal(getSource('addition', [sourceTrue], 'allOff'), null));
    test('allOn: Quelle trotz individuell aus verfügbar', () => assert.deepEqual(getSource('addition', [sourceFalse], 'allOn'), ['Pyramide']));
    test('custom: individuell ausgeschaltete Quelle wird ignoriert', () => assert.equal(getSource('addition', [sourceFalse], 'custom'), null));
    test('custom: eingeschaltete Quelle funktioniert', () => assert.deepEqual(getSource('addition', [sourceTrue], 'custom'), ['Pyramide']));
    test('Schlüssel muss exakt übereinstimmen', () => assert.equal(getSource('subtraction', [sourceTrue], 'allOn'), null));
    test('allOff erhält vorhandene Zielsymbole', () => assert.deepEqual(inherit([targetTrue], [sourceTrue], 'allOff')[0].mnemonics, ['Tiger']));
    test('allOn übernimmt trotz individuell ausgeschaltetem Ziel', () => assert.deepEqual(inherit([targetFalse], [sourceFalse], 'allOn')[0].mnemonics, ['Pyramide']));
    test('custom übernimmt bei beiden eingeschalteten Einzelregeln', () => assert.deepEqual(inherit([targetTrue], [sourceTrue], 'custom')[0].mnemonics, ['Pyramide']));
    test('custom überschreibt kein individuell ausgeschaltetes Ziel', () => assert.deepEqual(inherit([targetFalse], [sourceTrue], 'custom')[0].mnemonics, ['Tiger']));
    test('custom übernimmt nichts von ausgeschalteter Quelle', () => assert.deepEqual(inherit([targetTrue], [sourceFalse], 'custom')[0].mnemonics, ['Tiger']));
    test('Einträge ohne zugehörigen Schlüssel bleiben unverändert', () => assert.deepEqual(inherit([otherKey], [sourceTrue], 'allOn')[0].mnemonics, ['Sonne']));
    test('Fehlende Quelle erhält Zielsymbole', () => assert.deepEqual(inherit([targetTrue], [], 'allOn')[0].mnemonics, ['Tiger']));
    test('Übernommene Symbolarrays sind unabhängig', () => {
      const result = inherit([targetTrue], [sourceTrue], 'allOn');
      result[0].mnemonics[0] = 'Igel';
      assert.deepEqual(sourceTrue.items[0].mnemonics, ['Pyramide']);
    });

    console.log('\nA7: Synchronisierung und Speichern');
    function both(a = true, b = true) {
      return [list('Mathe', [item('plus-mathe', 'addition', 'Pyramide', a)]), list('IT', [item('plus-it', 'addition', 'Tiger', b)], 'itSymbols')];
    }
    test('allOff synchronisiert auch bei beiden aktiviert nichts', () => assert.deepEqual(sync(both(), [item('plus-mathe', 'addition', 'Eule', true)], 'allOff'), both()));
    test('allOn überschreibt das passende Symbol in anderer Liste', () => assert.deepEqual(symbolOf(sync(both(false, false), [item('plus-mathe', 'addition', 'Eule', false)], 'allOn'), 'IT', 'plus-it'), ['Eule']));
    test('custom synchronisiert bei beiden aktiviert', () => assert.deepEqual(symbolOf(sync(both(), [item('plus-mathe', 'addition', 'Eule', true)], 'custom'), 'IT', 'plus-it'), ['Eule']));
    test('custom: deaktivierte Quelle verändert kein Ziel', () => assert.deepEqual(sync(both(), [item('plus-mathe', 'addition', 'Eule', false)], 'custom'), both()));
    test('custom: deaktiviertes Ziel bleibt unverändert', () => assert.deepEqual(symbolOf(sync(both(true, false), [item('plus-mathe', 'addition', 'Eule', true)], 'custom'), 'IT', 'plus-it'), ['Tiger']));
    test('Beim Synchronisieren bleiben andere Schlüssel unverändert', () => {
      const l = [list('IT', [item('plus-it', 'addition', 'Tiger'), otherKey], 'itSymbols')];
      assert.deepEqual(symbolOf(sync(l, [item('plus-mathe', 'addition', 'Eule')], 'allOn'), 'IT', 'minus-it'), ['Sonne']);
    });
    test('Leeres Quellsymbol darf nicht überschreiben', () => assert.deepEqual(sync(both(), [item('plus-mathe', 'addition', '   ')], 'allOn'), both()));
    test('Synchronisierung trimmt Symbole und entfernt Leerzeichen-Einträge', () => assert.deepEqual(symbolOf(sync(both(), [item('plus-mathe', 'addition', ['  Eule  ', '  ', ' Wolf '])], 'allOn'), 'IT', 'plus-it'), ['Eule', 'Wolf']));
    test('allOn überschreibt nie individuelle gespeicherte Flags', () => {
      const actual = sync(both(false, false), [item('plus-mathe', 'addition', 'Eule', false)], 'allOn');
      assert.equal(flagOf(actual, 'Mathe', 'plus-mathe'), false);
      assert.equal(flagOf(actual, 'IT', 'plus-it'), false);
    });
    test('Synchronisierung mutiert Eingabelisten nicht', () => {
      const initial = both(); const before = structuredClone(initial);
      sync(initial, [item('plus-mathe', 'addition', 'Eule')], 'allOn');
      assert.deepEqual(initial, before);
    });
    test('Speichern allOff: zweites Ziel bleibt unverändert', () => {
      const result = save({ savedLists: both(), editingListId: 'Mathe', listName: 'Mathe', listType: 'science', subtype: 'mathematicalSymbols', items: [item('plus-mathe', 'addition', 'Eule', true)], inheritanceMode: 'allOff' });
      assert.deepEqual(symbolOf(result.updatedLists, 'IT', 'plus-it'), ['Tiger']);
      assert.deepEqual(symbolOf(result.updatedLists, 'Mathe', 'plus-mathe'), ['Eule']);
      assert.equal(result.savedListId, 'Mathe');
    });
    test('Speichern allOn: zweites Ziel wird aktualisiert', () => {
      const result = save({ savedLists: both(false, false), editingListId: 'Mathe', listName: 'Mathe', listType: 'science', subtype: 'mathematicalSymbols', items: [item('plus-mathe', 'addition', 'Eule', false)], inheritanceMode: 'allOn' });
      assert.deepEqual(symbolOf(result.updatedLists, 'IT', 'plus-it'), ['Eule']);
      assert.equal(flagOf(result.updatedLists, 'IT', 'plus-it'), false);
    });
    test('Speichern custom: deaktiviertes Ziel bleibt unverändert', () => {
      const result = save({ savedLists: both(true, false), editingListId: 'Mathe', listName: 'Mathe', listType: 'science', subtype: 'mathematicalSymbols', items: [item('plus-mathe', 'addition', 'Eule', true)], inheritanceMode: 'custom' });
      assert.deepEqual(symbolOf(result.updatedLists, 'IT', 'plus-it'), ['Tiger']);
    });
    test('Anlegen einer neuen Liste synchronisiert ebenfalls bei allOn', () => {
      const result = save({ savedLists: [sourceTrue], editingListId: null, listName: 'Neue IT', listType: 'science', subtype: 'itSymbols', items: [item('plus-it', 'addition', 'Eule', false)], inheritanceMode: 'allOn' });
      assert.equal(result.updatedLists.length, 2);
      assert.deepEqual(symbolOf(result.updatedLists, 'Mathe', 'plus-mathe'), ['Eule']);
    });
    test('Wechsel allOff → custom bewahrt individuelle Flags', () => {
      const initial = both(false, true);
      const disabled = sync(initial, [item('plus-mathe', 'addition', 'Eule', false)], 'allOff');
      const restored = sync(disabled, [item('plus-mathe', 'addition', 'Eule', false)], 'custom');
      assert.equal(flagOf(restored, 'Mathe', 'plus-mathe'), false);
      assert.equal(flagOf(restored, 'IT', 'plus-it'), true);
    });
    test('Unbekannte Einträge ohne Schlüssel bleiben bei allOn unangetastet', () => {
      const initial = [list('IT', [item('x', null, 'Eiche')], 'itSymbols')];
      assert.deepEqual(sync(initial, [item('q', 'addition', 'Eule')], 'allOn'), initial);
    });

    console.log(`\nErgebnis: ${passes} bestanden, ${failures} fehlgeschlagen.`);
    if (failures) process.exitCode = 1;
  }
} finally {
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
}
