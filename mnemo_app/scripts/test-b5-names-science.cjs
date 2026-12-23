/**
 * Mnemo B5 – Reine lokale Tests (kein API-Zugriff und kein Zugriff auf AsyncStorage).
 * Start: node scripts/test-b5-names-science.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const load = (rel) => {
  const code = ts.transpileModule(read(rel), {
    fileName:rel,
    compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020},
  }).outputText;
  const mod = {exports:{}};
  new Function('exports','module','require',code)(mod.exports,mod,() => {throw Error('B5: unerwarteter Import');});
  return mod.exports;
};
const names = load('src/utils/listName.ts');
const meta = load('src/i18n/scienceMetadata.ts');
const catalog = load('src/i18n/translations.ts');
let passed=0;
const check=(label, fn) => { fn(); passed++; console.log('OK  '+label); };
const subtypes = [
  'zeroToHundred','thousands','latinUppercase','latinLowercase','greekUppercase','greekLowercase',
  'hebrew','specialCharacters','mathematicalSymbols','physicalSymbols','chemicalSymbols','itSymbols','codingSyntax',
  'bashCommands','gitBashCommands','pythonFunctions',
];
check('16 automatische Listentypen auf Deutsch und Englisch', () => {
  for(const subtype of subtypes) {
    assert.ok(names.getAutomaticListName(subtype,'de'));
    assert.ok(names.getAutomaticListName(subtype,'en'));
  }
});
check('Deutsche Standardnamen unveraendert', () => {
  assert.equal(names.getAutomaticListName('zeroToHundred'),'Zahlen · 0–100');
  assert.equal(names.getAutomaticListName('thousands'),'Zahlen · 1.000–20.000');
  assert.equal(names.getAutomaticListName('pythonFunctions'),'Wissenschaft · IT · Programmiersprachen · Python · Built-in Funktionen');
});
check('Neue englische automatische Namen', () => {
  assert.equal(names.getAutomaticListName('zeroToHundred','en'),'Numbers · 0–100');
  assert.equal(names.getAutomaticListName('physicalSymbols','en'),'Science · Physics');
});
check('Alle bisherigen deutschen Auto-Namen lokalisiert', () => {
  for(const subtype of subtypes) {
    const de=names.getAutomaticListName(subtype,'de');
    const en=names.getAutomaticListName(subtype,'en');
    assert.equal(names.getLocalizedListName(de,subtype,'en'), en);
  }
});
check('English -> Deutsch klappt ebenfalls', () => {
  for(const subtype of subtypes) {
    const de=names.getAutomaticListName(subtype,'de');
    const en=names.getAutomaticListName(subtype,'en');
    assert.equal(names.getLocalizedListName(en,subtype,'de'), de);
  }
});
check('Eigene gespeicherte Namen werden niemals uebersetzt', () => {
  assert.equal(names.getLocalizedListName('Meine private Liste','physicalSymbols','en'),'Meine private Liste');
  assert.equal(names.getLocalizedListName('Science list notes','physicalSymbols','de'),'Science list notes');
});
check('Kein stilles Umbenennen des SavedList-Objekts', () => {
  const list={id:'1',name:'Wissenschaft · Physik',subtype:'physicalSymbols',items:[{value:'F',mnemonics:['Elefant']}]};
  assert.equal(names.getLocalizedListName(list.name,list.subtype,'en'),'Science · Physics');
  assert.equal(list.name,'Wissenschaft · Physik');
  assert.equal(list.items[0].mnemonics[0],'Elefant');
});
check('Namen ohne bekannten Untertyp nicht veraendern', () => {
  assert.equal(names.getLocalizedListName('Eigener Name', 'nichtVorhanden', 'en'),'Eigener Name');
});
check('Dialoge koennen Auto-Namen auch ohne Subtyp uebersetzen', () => {
  assert.equal(names.localizeKnownAutomaticName('Wissenschaft · IT · Operatoren','en'),'Science · IT · Operators');
  assert.equal(names.localizeKnownAutomaticName('Benutzerdefiniert','en'),'Benutzerdefiniert');
});
const expectedCounts = {mathematicalSymbols:25,physicalSymbols:15,chemicalSymbols:24,itSymbols:21,bashCommands:168,gitBashCommands:38,pythonFunctions:47,codingSyntax:61};
check('Alle 399 vorhandenen Fachbeschreibungen abgedeckt', () => {
  assert.equal(Object.values(expectedCounts).reduce((a,b)=>a+b,0),399);
  for(const [key,count] of Object.entries(expectedCounts)) {
    assert.equal(Object.keys(meta.ENGLISH_SCIENCE_MEANINGS[key]).length,count,key);
  }
});
check('Vorlagen-Schluessel stimmen mit dem Server-Snapshot ueberein', () => {
  const signatures={mathematicalSymbols:'bb395f477a7ff38fe6',physicalSymbols:'cb440e83a6874e4728',chemicalSymbols:'27d87e6cabf5c205eb',itSymbols:'50a1953107b1b9224d',bashCommands:'6660a758c250fcea7a',gitBashCommands:'0949fbbfc021bd7e93',pythonFunctions:'577c02ee07c22fae84',codingSyntax:'4b76d5a8a19166b2df'};
  for(const [type,hash] of Object.entries(signatures)) {
    const keys=Object.keys(meta.ENGLISH_SCIENCE_MEANINGS[type]).sort().join('\n');
    assert.equal(crypto.createHash('sha256').update(keys).digest('hex').slice(0,18),hash,type);
  }
});
check('Alle englischen Fachtexte sind nicht leer',()=>{
  for(const group of Object.values(meta.ENGLISH_SCIENCE_MEANINGS)) {
    for(const [value,text] of Object.entries(group)) assert.ok(text.trim(),value);
  }
});
check('Physik und Chemie wechseln richtig',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'F',meaning:'Kraft'},'physicalSymbols','en'),'Force');
  assert.equal(meta.getLocalizedItemDescription({value:'H',meaning:'Wasserstoff'},'chemicalSymbols','en'),'Hydrogen');
  assert.equal(meta.getLocalizedItemDescription({value:'ρ',meaning:'Dichte'},'physicalSymbols','en'),'Density');
});
check('Mathematik und IT gleichen Zeichen unterschiedliche Bedeutungen zuordnen',()=>{
  const itm={value:'=',meaning:'Gleich'};
  assert.equal(meta.getLocalizedItemDescription(itm,'mathematicalSymbols','en'),'Equal to');
  assert.equal(meta.getLocalizedItemDescription({...itm,meaning:'Zuweisung'},'itSymbols','en'),'Assignment');
});
check('Bash-, Git-, Python- und Coding-Texte wechseln',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'pwd',meaning:'Aktueller Pfad'},'bashCommands','en'),'Current path');
  assert.equal(meta.getLocalizedItemDescription({value:'git status',meaning:'Arbeitsstatus anzeigen'},'gitBashCommands','en'),'Show working tree status');
  assert.equal(meta.getLocalizedItemDescription({value:'len(object)',meaning:'Länge'},'pythonFunctions','en'),'Length');
  assert.equal(meta.getLocalizedItemDescription({value:'dictionary',meaning:'Schlüssel-Wert-Struktur'},'codingSyntax','en'),'Key-value structure');
});
check('Zurueck zu Deutsch: originales meaning unveraendert',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'F',meaning:'Kraft'},'physicalSymbols','de'),'Kraft');
  assert.equal(meta.getLocalizedItemDescription({value:'pwd',meaning:'Aktueller Pfad'},'bashCommands','de'),'Aktueller Pfad');
});
check('Unbekannte neue Serverwerte fallen sicher auf Original zurueck',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'NEU',meaning:'Neue Beschreibung'},'physicalSymbols','en'),'Neue Beschreibung');
});
check('Transkriptionen fuer griechische Buchstaben haben englische Varianten',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'μ',transcription:'My'},'greekLowercase','en'),'Mu');
  assert.equal(meta.getLocalizedItemDescription({value:'ω',transcription:'Omega'},'greekLowercase','en'),'Omega');
  assert.equal(meta.getLocalizedItemDescription({value:'μ',transcription:'My'},'greekLowercase','de'),'My');
});
check('Hebraeische Transkriptionen bleiben darstellbar',()=>{
  assert.equal(meta.getLocalizedItemDescription({value:'ש',transcription:'Schin'},'hebrew','en'),'Shin');
  assert.equal(meta.getLocalizedItemDescription({value:'א',transcription:'Alef'},'hebrew','en'),'Alef');
});
check('Metadata- und Merksymbol-Werte bleiben unveraendert',()=>{
  const item={value:'F',meaning:'Kraft',transcription:undefined,mnemonics:['Hund'],sharedOperatorKey:'x',sharedInheritanceEnabled:false};
  const before=JSON.stringify(item);
  assert.equal(meta.getLocalizedItemDescription(item,'physicalSymbols','en'),'Force');
  assert.equal(JSON.stringify(item),before);
});
check('Autogenerierte Texte haben keinen Einfluss auf Storage-Format',()=>{
  assert.match(read('src/hooks/useMode1Controller.ts'),/existingList\?\.name \?\? automaticListName/);
  assert.match(read('src/hooks/useMode1Controller.ts'),/savedList\.name/);
  assert.match(read('src/app/index.tsx'),/getAutomaticListName\(selectedSubtype, language\)/);
  // Die sichtbare Überschrift ist jetzt immer der lokalisierte automatische Name.
  // Die gespeicherten Namen bleiben im Controller unverändert.
  assert.match(read('src/components/mode1/MnemonicListEditor.tsx'),/getLocalizedItemDescription\(item, selectedSubtype, language\)/);
});
check('Einstellungs-Hinweis nennt nur noch B6 als offenen KI-Schritt',()=>{
  assert.match(catalog.translate('de','settings.languageRolloutNote'),/B6/);
  assert.match(catalog.translate('en','settings.languageRolloutNote'),/AI-generated/);
});
console.log(`\nB5 bestanden: ${passed} Pruefungen, 0 Fehler.`);
