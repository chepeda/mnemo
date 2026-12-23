/**
 * Mnemo B4 – Uebersetzungen des Listen-Editors.
 * Aufruf im Projekt: node scripts/test-b4-editor.cjs
 * Nur lesende Tests: keine Listen, Keys, Storage- oder Server-Dateien werden geschrieben.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function source(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function transpile(sourceCode, fileName, requirements = {}) {
  const out = ts.transpileModule(sourceCode, {
    fileName,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const mockedRequire = (id) => {
    if (Object.hasOwn(requirements, id)) return requirements[id];
    throw new Error(`Unerwarteter Import ${id} in ${fileName}`);
  };
  new Function('module','exports','require',out)(mod,mod.exports,mockedRequire);
  return mod.exports;
}
const catalog = source('src/i18n/translations.ts');
const { translations, translate } = transpile(catalog, 'translations.ts');
const listNameUtils = transpile(source('src/utils/listName.ts'), 'listName.ts');
const majorNumberCollisions = transpile(source('src/utils/majorNumberCollisions.ts'), 'majorNumberCollisions.ts');
const validation = transpile(source('src/utils/mnemonicValidation.ts'), 'mnemonicValidation.ts', { '../i18n/translations': { translate }, './listName': listNameUtils, './majorNumberCollisions': majorNumberCollisions });
let passes = 0;
function check(label, fn) { fn(); passes++; console.log('OK ' + label); }

check('Deutsch und Englisch haben genau dieselben Schluessel', () => {
  assert.deepEqual(Object.keys(translations.de).sort(), Object.keys(translations.en).sort());
});
check('Alle neuen Editor-Schluessel sind in beiden Sprachen vorhanden', () => {
  const keys = Object.keys(translations.de).filter(key => key.startsWith('mode1.'));
  assert.ok(keys.length >= 90, `Nur ${keys.length} mode1-Schluessel`);
  for (const key of keys) {
    for (const lang of ['de','en']) assert.ok(translations[lang][key], `${lang}/${key}`);
  }
});
check('Platzhalter stimmen in beiden Sprachen ueberein', () => {
  const paramNames = text => [...text.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)].map(m => m[1]).sort();
  for (const key of Object.keys(translations.de)) {
    assert.deepEqual(paramNames(translations.de[key]), paramNames(translations.en[key]), key);
  }
});
check('Haupttitel und Beschreibung wechseln korrekt', () => {
  assert.equal(translate('de', 'mode1.title'), 'Symbol-Listen-Editor');
  assert.equal(translate('en', 'mode1.title'), 'Symbol List Editor');
  assert.match(translate('en','mode1.description'), /numbers/);
});
check('Vererbungsstatus wird mit Variablen uebersetzt', () => {
  assert.equal(translate('de','mode1.inheritanceStatus',{status:'aus',global:' (global)'}), 'Vererbung: aus (global)');
  assert.equal(translate('en','mode1.inheritanceStatus',{status:'off',global:' (global)'}), 'Inheritance: off (global)');
});
check('Bestaetigungen mit Listenname sind parametrisierbar', () => {
  assert.match(translate('en','mode1.deleteNamedList',{name:'Testliste'}), /Testliste/);
  assert.match(translate('de','mode1.deleteNamedList',{name:'Testliste'}), /Testliste/);
});
check('Englische Texte fuer Generierung und Kategorien vorhanden', () => {
  assert.equal(translate('en','mode1.category.famousPeople'), 'Famous people');
  assert.equal(translate('en','mode1.fillRemaining'), 'Fill remaining entries');
});
check('Englische Symbole-Bezeichnungen werden nicht an gespeicherte Daten gebunden', () => {
  assert.match(source('src/components/mode1/SavedListsPanel.tsx'), /return t\("mode1\.savedLabel\.mathematicalSymbols"\)/);
  assert.match(source('src/components/mode1/SavedListsPanel.tsx'), /savedList\.name/);
  assert.match(source('src/hooks/useMode1Controller.ts'), /getAutomaticListName\(/);
});
check('Alle relevanten Auswahl-Komponenten nutzen useI18n', () => {
  for (const f of ['ListTypeSelector','NumberSubtypeSelector','LetterSubtypeSelector','ScienceSubtypeSelector','ITSectionSelector','SymbolCategorySelector']) {
    assert.match(source(`src/components/mode1/${f}.tsx`), /useI18n\(\)/,f);
  }
});
check('Editor zeigt uebersetzte Vererbung an', () => {
  const s=source('src/components/mode1/MnemonicListEditor.tsx');
  assert.match(s,/t\("mode1\.inheritanceStatus"/);
  assert.match(s,/nativeNonNumber \? t\("settings\.inheritance"\) : inheritanceStatusLabel/);
  assert.match(s,/isSharedInheritanceEnabled\(item, inheritanceMode\)/);
});
check('Editor hat sprachabhaengige Symbol-Platzhalter', () => {
  assert.match(source('src/components/mode1/MnemonicListEditor.tsx'), /placeholder=\{t\("mode1\.symbolPlaceholder"\)\}/);
});
check('Dialoge und Controller verwenden Uebersetzungen', () => {
  for (const f of ['Mode1Dialogs.tsx','SharedMnemonicDialog.tsx']) assert.match(source(`src/components/mode1/${f}`), /const \{ t(?:, language)? \} = useI18n\(\)/);
  assert.match(source('src/hooks/useMode1Controller.ts'), /t\("mode1\.autosaveTitle"\)/);
});
check('Keine Aenderung an Speicherschluesseln oder Payload-Schema in B4', () => {
  assert.match(source('src/hooks/useMode1Controller.ts'), /buildSavedListsAfterSave\(\{/);
  assert.match(source('src/hooks/useMode1Controller.ts'), /saveStoredLists\(/);
});
check('Englische Fehlermeldung innerhalb derselben Liste', () => {
  const a = { id:'1', value:'+', mnemonics:['Fox'] };
  const b = { id:'2', value:'-', mnemonics:['Fox'] };
  const msg = validation.getMnemonicConflict(b,0,'Fox',[a,b],[],null,'en');
  assert.match(msg,/already used/);
  assert.match(msg,/this list/);
});
check('Matching brackets can share a symbol while other duplicates still conflict', () => {
  for (const [open, close] of ["()", "[]", "{}", "<>"]) {
    const first = { id: 'open', value: open, mnemonics: ['Iglu'] };
    const second = { id: 'close', value: close, mnemonics: [' iglu '] };
    const unrelated = { id: 'other', value: '+', mnemonics: ['Iglu'] };
    const saved = { id: 'saved', name: 'Other', items: [first] };
    assert.equal(validation.getMnemonicConflict(second, 0, 'Iglu', [first, second], [], null), null);
    assert.equal(validation.getMnemonicConflict(second, 0, 'Iglu', [second], [saved], null), null);
    assert.equal(validation.validateMnemonics([first, second], [], null), null);
    assert.equal(validation.validateMnemonics([second], [saved], null), null);
    assert.ok(validation.getMnemonicConflict(second, 0, 'Iglu', [first, second, unrelated], [], null));
    assert.ok(validation.validateMnemonics([first, second, unrelated], [], null));
    assert.ok(validation.validateMnemonics([first, second, { ...second, id: 'duplicate' }], [], null));
  }
});
check('Deutsch bleibt Standard fuer bestehenden Code', () => {
  const a={id:'1',value:'+',mnemonics:['Wolf']};
  const b={id:'2',value:'-',mnemonics:['Wolf']};
  assert.match(validation.getMnemonicConflict(b,0,'Wolf',[a,b],[],null),/dieser Liste/);
});
check('Englische Konfliktmeldung gegen gespeicherte Listen', () => {
  const saved={id:'other',name:'Other',items:[{id:'saved',value:'+',mnemonics:['Fox']} ]};
  const item={id:'current',value:'-',mnemonics:['Fox']};
  const msg=validation.getMnemonicConflict(item,0,'Fox',[item],[saved],null,'en');
  assert.match(msg,/already used/);
  assert.match(msg,/Other/);
});
check('Gemeinsamer Schluessel bleibt von der Duplikatregel ausgenommen', () => {
  const saved={id:'other',name:'Other',items:[{id:'saved',value:'+',sharedOperatorKey:'plus',mnemonics:['Fox']}]};
  const item={id:'current',value:'+',sharedOperatorKey:'plus',mnemonics:['Fox']};
  assert.equal(validation.getMnemonicConflict(item,0,'Fox',[item],[saved],null,'en'),null);
});
check('Major-System-Konflikte werden zweisprachig erkannt, nur bei Zahlenlisten', () => {
  const item = { id:'current', value:'17', mnemonics:[''] };
  const majorSymbols = new Set([majorNumberCollisions.normalizedMajorSymbol('Fox')]);
  for (const lang of ['de','en']) {
    assert.equal(validation.getMnemonicConflict(item,0,' FOX ',[item],[],null,lang,majorSymbols,'numbers'),
      translate(lang,'mode1.conflictMajor',{ mnemonic:'FOX' }));
    assert.equal(validation.getMnemonicConflict(item,0,'Fox',[item],[],null,lang,majorSymbols,'letters'),null);
    assert.equal(validation.getMnemonicConflict(item,0,'Wolf',[item],[],null,lang,majorSymbols,'numbers'),null);
  }
});
check('Leere Symbole werden nicht als Fehler markiert', () => {
  const item={id:'current',value:'+',mnemonics:['']};
  assert.equal(validation.getMnemonicConflict(item,0,'',[item],[],null,'en'),null);
});
check('Zahlenformatierung im Editor haengt an der Sprache', () => {
  assert.match(source('src/components/mode1/MnemonicListEditor.tsx'), /language === "en" \? "en-US" : "de-DE"/);
});
check('Wissenschaftliche Daten sind trotz B5 weiterhin kompatibel', () => {
  const controller=source('src/hooks/useMode1Controller.ts');
  assert.match(controller,/getAutomaticListName\(/);
  assert.ok(source('src/config/scienceListStructure.ts').length>100);
});

console.log(`\nB4 bestanden: ${passes} Pruefungen, 0 Fehler.`);
