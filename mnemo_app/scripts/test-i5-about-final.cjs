/**
 * I5: gemeinsame Regression der drei Über-Mnemo-Seiten.
 * Nur lokale Quelltext-/Typprüfungen; kein Browser, Netzwerk oder gespeicherte Daten.
 * Start: node scripts/test-i5-about-final.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const files = {
  about: read('src/components/about/AboutPage.tsx'),
  demo: read('src/components/about/LearningMethodDemo.tsx'),
  research: read('src/components/about/ResearchEvidence.tsx'),
  project: read('src/components/about/ProjectOverview.tsx'),
  drawer: read('src/components/navigation/MnemoDrawer.tsx'),
  layout: read('src/app/_layout.tsx'),
  theme: read('src/theme/palette.ts'),
  help: read('src/context/HelpContext.tsx'),
  translations: read('src/i18n/translations.ts'),
};
let count=0;
const check = (name, fn) => { fn(); console.log(`OK ${++count}: ${name}`); };
function translationEntries(name) {
  const ast = ts.createSourceFile('translations.ts', files.translations, ts.ScriptTarget.Latest, true);
  let result;
  const traverse = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) {
      let init = node.initializer;
      while (ts.isAsExpression(init) || ts.isSatisfiesExpression(init) || ts.isParenthesizedExpression(init)) init=init.expression;
      assert(ts.isObjectLiteralExpression(init));
      result = new Map();
      for (const p of init.properties) {
        if (!ts.isPropertyAssignment(p)) continue;
        const key = p.name.text;
        assert(!result.has(key), `Duplicate ${name} key: ${key}`);
        result.set(key, p.initializer.text);
      }
    }
    ts.forEachChild(node, traverse);
  };
  traverse(ast);
  assert(result, `${name} catalog missing`);
  return result;
}
const de=translationEntries('de'), en=translationEntries('en');
const aboutKeys=[...new Set(Object.values(files).flatMap(src => [...src.matchAll(/"((?:about|navigation)\.[\w.]+)"/g)].map(m=>m[1])))];

check('Alle drei eigenen Informationsrouten sind im Layout eingetragen', () => {
  for (const name of ['method','research','project']) {
    assert(fs.existsSync(path.join(root,`src/app/about/${name}.tsx`)));
    assert(files.layout.includes(`<Stack.Screen name="about/${name}" />`));
  }
});
check('Drawer zeigt Über Mnemo unter Modus 3, nicht als weiteren Lernmodus', () => {
  const m3=files.drawer.indexOf('<TrainingDrawerNode node={trainingDrawerRoot}');
  const about=files.drawer.indexOf('accessibilityLabel={t("navigation.about")}');
  assert(m3 >= 0 && about > m3);
  assert(files.drawer.includes('accessibilityState={{ expanded: aboutExpanded, selected: isAbout }}'));
});
check('Drawer bewahrt aktive Unterseite und die Header-X-Korrektur', () => {
  for (const name of ['method','research','project']) assert(files.drawer.includes(`pathname === "/about/${name}"`));
  assert(files.drawer.includes('left: -drawerOffset, width'));
  assert(files.drawer.includes('const [desktopExpanded, setDesktopExpanded] = useState(false)'));
});
check('Sprache hat identische Keys und vollständig belegte About-Texte', () => {
  assert.equal(de.size,en.size);
  for(const k of aboutKeys.filter(k=>k.startsWith('about.') || k.startsWith('navigation.about'))) {
    assert(de.get(k)?.trim(),`Missing DE ${k}`);
    assert(en.get(k)?.trim(),`Missing EN ${k}`);
  }
});
check('Deutsch und Englisch: alle drei Navigationsbezeichnungen', () => {
  for(const k of ['navigation.about','navigation.aboutMethod','navigation.aboutResearch','navigation.aboutProject']) {
    assert(de.has(k)); assert(en.has(k));
  }
});
check('Kein I2-, I3- oder I4-Platzhalter in den Informationsseiten', () => {
  for(const [k,v] of de) if(k.startsWith('about.')) assert(!/(?:folgt in I[234]|coming in I[234]|Platzhalter|placeholder)/i.test(v),`${k}: placeholder`);
});
check('Alle Informationsseiten verwenden ein zentrales responsives ScrollView', () => {
  assert(files.about.includes('<ScrollView'));
  assert(files.about.includes('contentContainerStyle={[styles.scrollContent, compact && styles.scrollContentCompact]}'));
  assert(files.about.includes('keyboardShouldPersistTaps="handled"'));
});
check('Gemeinsame Mobile-Variante nur für schmale Breiten', () => {
  assert(files.about.includes('const compact = width < 390'));
  assert(files.about.includes('scrollContentCompact: { paddingHorizontal: 12, paddingTop: 20 }'));
  assert(files.about.includes('titleCompact: { fontSize: 29, lineHeight: 38 }'));
  assert(files.about.includes('cardCompact: { padding: 15 }'));
});
check('Drei-Modi-Leitfaden eingebunden; Demo und Kurzfassung ausgeblendet', () => {
  assert(files.about.includes('section === "method" && <LearningMethodGuide part="foundation" />'));
  assert(files.about.includes('section === "method" && <LearningMethodGuide part="application" />'));
  assert(!files.about.includes('LearningMethodDemo'));
  assert(!files.about.includes('about.method.roadmapTitle'));
  assert(files.about.includes('section === "research" && <ResearchEvidence />'));
});
check('Mobile-Lernstrecke reduziert Polsterung ohne Schrittlogik zu verändern', () => {
  assert(files.demo.includes('const compact = width < 390'));
  assert(files.demo.includes('compact && styles.demoCompact'));
  assert(files.demo.includes('demoCompact: { padding: 14, gap: 11 }'));
  assert(files.demo.includes('setAnswer(null)'));
  assert(files.demo.includes('setStep(2)'));
});
check('Demonstration schützt Lernlisten und arbeitet ohne KI', () => {
  assert(!/\bfetch\s*\(|mnemonicApi|AsyncStorage|saveList\s*\(|generateMnemonic\s*\(/.test(files.demo));
});
check('Alle Übungsaktionen sind im Hilfemodus deaktiviert', () => {
  assert(files.demo.includes('disabled={isHelpMode || answer !== null}'));
  assert(files.demo.includes('accessibilityState={{ disabled: isHelpMode }}'));
  assert(files.demo.includes('disabled={isHelpMode || (step === 0 && !selected)}'));
});
check('Studienbereich hat elf unabhängig aufklappbare Methodenkategorien', () => {
  const catalog = read('src/components/about/researchCatalog.ts');
  assert.equal((catalog.match(/\{ id: "\w+", name:/g) || []).length, 11);
  assert(files.research.includes('const [expandedIds, setExpandedIds] = useState<string[]>([])'));
  assert(files.research.includes('accessibilityState={{ expanded, disabled: isHelpMode }}'));
});
check('Studien haben überprüfbare Quellenangaben und getrennte Kernaussagen', () => {
  const catalog = read('src/components/about/researchCatalog.ts');
  assert((catalog.match(/url: "https:\/\/(?:doi\.org|pubmed\.ncbi\.nlm\.nih\.gov)/g) || []).length >= 28);
  assert(files.research.includes('study.title'));
  assert(files.research.includes('study.publication'));
  assert(files.research.includes('study.result[lang]'));
});
check('Wirksamkeit der App wird ausdrücklich von verwandter Forschung getrennt', () => {
  assert.match(de.get('about.research.cautionBody'),/nicht die Mnemo-App/i);
  assert.match(en.get('about.research.cautionBody'),/(?:not|has not)/i);
  assert.match(de.get('about.project.transparencyBody'),/nicht durch eine eigene kontrollierte Studie/);
});
check('Studienlinks sind erreichbar konzipiert, Fehlerzustand vorhanden', () => {
  assert(files.research.includes('Linking.openURL(url)'));
  assert(files.research.includes('catch {'));
  assert(files.research.includes('accessibilityRole="link"'));
  assert(files.research.includes('text.linkError'));
});
check('Auch die Studienkarten erhalten kompaktes Mobile-Padding', () => {
  assert(files.research.includes('const compact = width < 390'));
  assert(files.research.includes('compact && styles.compactPadding'));
  assert(files.research.includes('compactPadding: { padding: 13 }'));
});
check('Projektportrait: Mission und 3 Meilensteine bleiben, Prinzipien/FAQ entfallen', () => {
  for (const id of ['lists','dreamscapes','training']) assert(files.project.includes(`id: "${id}"`));
  for (const id of ['heroBody','missionBody','imaginationBody','roadmapTitle']) assert(files.project.includes(`about.project.${id}`));
  for (const removed of ['principlesTitle','transparencyTitle','faqTitle']) {
    assert(!files.project.includes(`about.project.${removed}`));
  }
  assert(files.about.includes('section !== "project" && <Text style={[styles.next'));
});
check('Projektstatus unterscheidet nutzbare und geplante Modi', () => {
  assert(files.project.includes('available: true'));
  assert.equal((files.project.match(/available: false/g)||[]).length,1);
  assert(files.project.includes('item.available ? palette.action : palette.mutedSurface'));
});
check('Major-System steht im verfügbaren Meilenstein für Modus 1', () => {
  assert.match(files.project, /id: "lists"[^\n]+body: "about\.project\.milestoneListsBody", available: true/);
  for (const [catalog, name] of [[de, /optionale Major-System/], [en, /optional Major System/]]) {
    assert.match(catalog.get('about.project.milestoneListsBody'), name);
    assert(!name.test(catalog.get('about.project.milestoneTrainingBody')));
    assert(!name.test(catalog.get('about.project.milestoneDreamscapesBody')));
  }
});
check('Ungewünschte Projektsektionen enthalten keine interaktiven Reste', () => {
  for (const token of ['const PRINCIPLES', 'const QUESTIONS', 'expandedQuestion', 'setExpandedQuestion', 'faqList', 'styles.transparency']) {
    assert(!files.project.includes(token), `${token} still present`);
  }
  assert(files.project.includes('disabled={isHelpMode}'));
});
check('Projekt-Responsive-Verhalten für Mission und Meilensteine bleibt erhalten', () => {
  assert(files.project.includes('const compact = width < 390'));
  for (const id of ['hero','milestone']) {
    assert(files.project.includes(`compact && styles.${id}Compact`),`${id} not responsive`);
  }
});
check('Weder fixe Bildschirmpositionen noch fest codierte Theme-Farben in den Seiten', () => {
  for(const name of ['about','demo','research','project']) {
    assert(!/#[0-9a-f]{3,8}\b/i.test(files[name]),`${name}: hardcoded color`);
    assert(!/position:\s*["']absolute["']/.test(files[name]),`${name}: absolute-positioned content`);
    assert(files[name].includes('useThemePalette()'),`${name}: missing theme`);
  }
});
check('Alle vier Paletten decken kontrastreiche Texte/Buttons ab', () => {
  function color(id,key) {
    const chunk=files.theme.slice(files.theme.indexOf(`  ${id}: {`));
    assert(chunk.startsWith(`  ${id}: {`));
    const match=chunk.split('  },',1)[0].match(new RegExp(`\\b${key}: "(#[a-fA-F0-9]{6})"`));
    assert(match,`${id}.${key}`);
    return match[1];
  }
  function lum(hex) {
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  }
  const contrast=(a,b)=>{const [hi,lo]=[lum(a),lum(b)].sort((a,b)=>b-a);return (hi+.05)/(lo+.05);};
  for (const id of ['classic','classicInverted','nightBlue','warmBeige']) {
    for(const [bg,fg] of [['background','text'],['card','text'],['panel','text'],['card','textMuted'],['action','actionText']]) {
      assert(contrast(color(id,bg),color(id,fg))>=4.5,`${id}: low contrast ${bg}/${fg}`);
    }
  }
});
check('Hilfemodus und zentrale Overlay-Anbindung bleiben unverändert', () => {
  assert(files.layout.includes('<HelpPopover />'));
  assert(files.layout.includes('<FloatingHelpButton />'));
  assert(files.about.includes('if (selectedHelpId) selectHelp(null)'));
});
check('App- und Projektdaten werden von I5 nicht verändert', () => {
  for(const name of ['about','research','project','demo']) {
    assert(!/AsyncStorage|saveMnemonic|updateSettings|writeFileSync|axios|\bfetch\s*\(/.test(files[name]));
  }
});
console.log(`\nI5: ${count}/${count} Prüfungen bestanden.`);
