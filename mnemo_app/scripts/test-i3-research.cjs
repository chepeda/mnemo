/** Research accordions test: bilingual method groups, source links and shortlist. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const catalog = read('src/components/about/researchCatalog.ts');
const ui = read('src/components/about/ResearchEvidence.tsx');
const page = read('src/components/about/AboutPage.tsx');
let count=0;
const check=(title,fn)=>{fn();console.log(`OK ${++count}: ${title}`);};
const categories=['story','chunking','association','pairs','mnemonics','visual','recall','spacing','digitImage','majorSystem','loci'];
const studies=[...catalog.matchAll(/id: "([a-z]+(?:-[a-z]+)*-\d{4})", authors: "([^"]+)", year: (\d{4})/g)];
check('Elf Kategorien mit individuellen Titeln',()=>{
  assert.deepEqual([...catalog.matchAll(/\{ id: "(\w+)", name:/g)].map(match => match[1]), categories);
});
check('Major-System-Kategorie verlinkt beide Quellen ohne doppelte Einträge',()=>{
  assert.match(catalog, /id: "majorSystem", name: \{ de: "Major-System[^"]+", en: "Major System[^"]+" \}, studies: \["hill-1997", "patton-lantzy-1987"\]/);
  for (const [id, source] of [
    ['hill-1997', 'https://pubmed.ncbi.nlm.nih.gov/9248820/'],
    ['patton-lantzy-1987', 'https://doi.org/10.1002/acp.2350010405'],
  ]) {
    const entries = catalog.split(/^  \{\r?\n    id: "/m).filter(part => part.startsWith(`${id}"`));
    assert.equal(entries.length, 1, id);
    assert(entries[0].includes(`url: "${source}"`));
  }
});
check('Major-System-Studien bilden zeitliche Befunde und gemischte Ergebnisse ab',()=>{
  const { RESEARCH_CATALOG } = require('../src/components/about/researchCatalog.ts');
  const hill = RESEARCH_CATALOG.find(study => study.id === 'hill-1997');
  assert.match(hill.publication, /23\(3\), 275–286.*10\.1080\/03610739708254284/);
  assert.match(hill.result.de, /kein Unterschied.*drei Tagen.*kleinen.*sieben Tagen.*statistisch signifikanten/);
  assert.match(hill.result.en, /no between-group difference.*modest advantage.*three days.*statistically significant.*seven days/);
  const patton = RESEARCH_CATALOG.find(study => study.id === 'patton-lantzy-1987');
  assert.match(patton.result.de, /dritten Experiment.*eigene Merkwörter.*schlechter/);
  assert.match(patton.result.en, /third experiment.*generated their own mnemonic keywords.*recalled less/);
});
check('Knapp dreißig oder mehr referenzierte Primärquellen und Übersichten',()=>assert(studies.length >= 29,`Found ${studies.length}`));
check('Jede Studie hat Originaltitel, Journal, URL und zwei kurze Ergebnisse',()=>{
  const parts=catalog.split(/^  \{\r?\n    id: "/m).slice(1);
  assert(parts.length>=29);
  for (const part of parts) {
    for(const key of ['title:', 'publication:', 'url: "https://', 'de:', 'en:']) assert(part.includes(key),`${key} missing in ${part.slice(0,35)}`);
  }
});
check('Vorgegebene Klassiker sind enthalten',()=>{
  for(const id of ['bower-clark-1969','borges-1976','miller-1956','bower-1970','paivio-1967','postman-1978','pan-2023','hu-ericsson-2012','roberts-2025'])
    assert(catalog.includes(`id: "${id}"`),id);
});
check('Sechs konkret belegte Loci-Arbeiten',()=>{
  for(const id of ['roediger-1980','legge-2012','dresler-2017','wagner-2021','kluger-2022','ondrej-2025']) assert(catalog.includes(`"${id}"`));
});
check('Loci-Metaanalyse enthält Effekt und Evidenzgrenze',()=>{
  assert(catalog.includes('d = 0,88')); assert(catalog.includes('niedrig bis sehr niedrig'));
  assert(catalog.includes('d = 0.88')); assert(catalog.includes('low to very low'));
});
check('Fachlich vorsichtige Aussagen zu Postman und Roberts',()=>{
  assert(catalog.includes('Symbole allein brachten keinen generellen Gedächtnisvorteil'));
  assert(catalog.includes('Bilder als Reiz oder Antwort'));
});
check('Alle Kategorien initial geschlossen',()=>assert(ui.includes('useState<string[]>([])')));
check('Jede Kategorie unabhängig auf- und zuklappbar',()=>{
  assert(ui.includes('prev.filter(item => item !== id)'));
  assert(ui.includes('[...prev, id]'));
  assert(ui.includes('expandedIds.includes(category.id)'));
});
check('Überschrift im geschlossenen Zustand sichtbar',()=>{
  assert(ui.includes('category.name[lang]'));
  assert(ui.includes('expanded && ('));
});
check('Verständliche Bibliografie und Quelllink für jede Studie',()=>{
  assert(ui.includes('study.authors')); assert(ui.includes('study.title')); assert(ui.includes('study.publication'));
  assert(ui.includes('Linking.openURL(url)')); assert(ui.includes('accessibilityRole="link"'));
});
check('Abschließende Auswahl von acht Mnemo-relevanten Quellen',()=>{
  const match=catalog.match(/export const MNEMO_RELEVANT_STUDY_IDS = \[([\s\S]*?)\] as const/);
  assert(match);
  assert.equal((match[1].match(/"[a-z]+(?:-[a-z]+)*-\d{4}"/g)||[]).length,8);
  for(const id of ['roediger-1980','legge-2012']) assert(match[1].includes(id));
});
check('Deutsch und Englisch ohne zusätzliche Änderungen an persönlichen Texten',()=>{
  assert(ui.includes('language === "en" ? "en" : "de"'));
  assert(ui.includes('study.result[lang]'));
  assert(page.includes('section === "research" && <ResearchEvidence />'));
});
check('Im Hilfemodus keine Fehlbedienung, kein Speicherzugriff',()=>{
  assert(ui.includes('disabled={isHelpMode}'));
  assert(!/fetch\(|AsyncStorage|saveList|updateSettings/.test(ui));
});
check('Vier Themes und responsive Layouts',()=>{
  assert(ui.includes('useThemePalette()')); assert(ui.includes('const compact = width < 390'));
  assert(!/#[a-f0-9]{3,8}\b/i.test(ui));
});
check('Alte redundante Forschungskarten entfernt',()=>assert(!page.includes('section === "research" && <View style={styles.cards}>')));
console.log(`\n${count}/${count} I3-Tests bestanden.`);
