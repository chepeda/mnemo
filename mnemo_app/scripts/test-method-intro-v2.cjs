/** Prueft die vorgeschlagene neue Lernmethoden-Einleitung in DE/EN. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ts = require('typescript');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const guide=read('src/components/about/LearningMethodGuide.tsx');
const page=read('src/components/about/AboutPage.tsx');
const translations=read('src/i18n/translations.ts');
const drawer=read('src/components/navigation/MnemoDrawer.tsx');
const ast=ts.createSourceFile('translations.ts',translations,ts.ScriptTarget.Latest,true);
const maps={};
function visit(node) {
  if(ts.isVariableDeclaration(node)&&['de','en'].includes(node.name.getText(ast))) {
    const lang=node.name.getText(ast); let obj=node.initializer;
    while(ts.isAsExpression(obj)||ts.isSatisfiesExpression(obj)||ts.isParenthesizedExpression(obj))obj=obj.expression;
    maps[lang]=new Map(obj.properties.filter(ts.isPropertyAssignment).map(p=>[p.name.text,p.initializer.text]));
  }
  ts.forEachChild(node,visit);
}
visit(ast);
let checks=0;
function check(label,fn){fn();console.log(`OK ${++checks}: ${label}`)}
check('TypeScript-Syntax der geaenderten Komponenten',()=>{
 for(const [name,src] of [['AboutPage.tsx',page],['LearningMethodGuide.tsx',guide]])assert.equal(ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX).parseDiagnostics.length,0);
 assert.equal(ast.parseDiagnostics.length,0);
});
check('Drei-Modi-Ueberschrift bleibt sichtbar',()=>{
 assert(guide.includes('t("about.method.guideLead")'));
});
check('Keine doppelte einleitende Methodenerklaerung',()=>{
 assert(page.includes('{section !== "method" && <Text style={[styles.intro, { color: palette.text }]}>{t(copy.intro)}</Text>}'));
 assert(guide.includes('t("about.method.guideFoundation")'));
});
check('Vorschlag 2 steht vollstaendig in Englisch',()=>{
 assert(maps.en.get('about.method.guideFoundation').includes('Memory techniques rarely have to work in isolation.'));
 assert(maps.en.get('about.method.guideFoundation').includes('these techniques overlap, complement one another'));
});
check('Natuerliche deutsche Entsprechung ist vorhanden',()=>{
 assert(maps.de.get('about.method.guideFoundation').includes('nicht isoliert eingesetzt'));
 assert(maps.de.get('about.method.guideFoundation').includes('überschneiden sich diese Techniken'));
});
check('Ueberleitung in Englisch und Deutsch',()=>{
 assert(maps.en.get('about.method.guideExpandPrompt').includes('expand the sections below'));
 assert(maps.de.get('about.method.guideExpandPrompt').includes('klappe die folgenden Abschnitte auf'));
});
check('Ueberleitung steht direkt nach den Prinzipien und vor Modus 1',()=>{
 const a=guide.indexOf('STAGES.map(stage =>'),b=guide.indexOf('t("about.method.guideExpandPrompt")'),c=guide.indexOf('eyebrow="about.method.guideMode1Eyebrow"');
 assert(a>=0&&b>a&&c>b);
});
check('Die drei Prinzipien haben keine Modus-Nummern',()=>{
 assert(!guide.includes('stage.number'));assert.equal((guide.match(/<ModeAccordion\s+eyebrow=/g)||[]).length,3);
});
check('Akkordeons starten weiterhin geschlossen',()=>{
 assert(guide.includes('const [expanded, setExpanded] = useState(false)'));
});
check('Kein Inhalt von Wissenschaft & Studien oder Projektseite geaendert',()=>{
 const script=read('scripts/apply-method-intro-v2.cjs');
 assert(!script.includes("'about.project.heroBody':"));
 assert(!script.includes('targets.research'));
 assert(!script.includes("'src/components/navigation/MnemoDrawer.tsx'"));
});
check('Drawer-Reihenfolge und Header-Position intakt',()=>{
 assert(drawer.includes('left: -drawerOffset, width'));
 for(const p of ['/about/project','/about/method','/about/research'])assert(drawer.includes(p));
});
check('DE und EN Textschluessel sind vollstaendig synchron',()=>{
 assert.equal(maps.de.size,maps.en.size);
 for(const k of maps.de.keys())assert(maps.en.has(k),k);
});
console.log(`\n${checks}/${checks} Tests bestanden.`);
