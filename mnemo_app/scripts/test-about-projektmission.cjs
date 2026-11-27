/** Lokaler, nicht-invasiver Test der Mnemo-Projektmission. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const component = fs.readFileSync(path.join(root, 'src/components/about/ProjectOverview.tsx'), 'utf8');
const translations = fs.readFileSync(path.join(root, 'src/i18n/translations.ts'), 'utf8');
let count = 0;
function ok(name, fn){ fn(); console.log(`OK ${++count}: ${name}`); }
function getCatalog(name) {
  const file = ts.createSourceFile('translations.ts', translations, ts.ScriptTarget.Latest, true);
  let result;
  function visit(node){
    if(ts.isVariableDeclaration(node) && node.name.getText(file)===name){
      let expr=node.initializer;
      while(ts.isAsExpression(expr) || ts.isSatisfiesExpression(expr) || ts.isParenthesizedExpression(expr)) expr=expr.expression;
      assert(ts.isObjectLiteralExpression(expr));
      result=new Map();
      for(const prop of expr.properties){
        if(!ts.isPropertyAssignment(prop)) continue;
        const key=prop.name.text;
        assert(!result.has(key), `Doppelter Key ${key}`);
        result.set(key, prop.initializer.text);
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(file); assert(result); return result;
}
const de=getCatalog('de'), en=getCatalog('en');
const needed=['heroOverline','heroTitle','heroBody','missionBody','imaginationBody','methodLinkIntro','methodLinkButton','intro'];
ok('Deutsch und Englisch besitzen dieselben Übersetzungsschlüssel', () => {
 assert.equal(de.size,en.size);
 for (const key of de.keys()) assert(en.has(key),key);
});
ok('Alle acht neuen bzw. aktualisierten Textfelder sind zweisprachig', () => {
 for (const s of needed) for(const c of [de,en]) assert(c.get('about.project.'+s)?.length>20 || s==='heroTitle' || s==='heroOverline',s);
});
ok('Die Mission erwähnt reale Gedächtniswettbewerbe, ohne Mnemo-Wirksamkeit zu behaupten', () => {
 assert(en.get('about.project.heroBody').includes('World Memory Championships'));
 assert.match(en.get('about.project.heroBody'), /effectiveness of mnemonic techniques/);
 assert.match(en.get('about.project.heroBody'), /some have been studied far more extensively than others/);
 assert.match(de.get('about.project.heroBody'), /Wirksamkeit von Mnemotechniken/);
 assert.match(de.get('about.project.heroBody'), /einige deutlich umfassender erforscht sind als andere/);
 for (const catalog of [de,en]) assert(!/\bMnemo\b/i.test(catalog.get('about.project.heroBody')), 'Forschungsaussage bezieht sich auf Techniken, nicht die App');
 assert(!/scientifically proven to improve/.test(en.get('about.project.heroBody')));
});
ok('KI ist ausdrücklich optional und nutzerkontrolliert', () => {
 for(const c of [de,en]) assert(/optional/.test(c.get('about.project.imaginationBody')));
});
ok('Projektseite zeigt die drei neuen Absätze an', () => {
 for(const s of ['missionBody','imaginationBody','methodLinkIntro']) assert(component.includes(`t("about.project.${s}")`));
});
ok('Link führt zur echten Lernmethoden-Seite', () => {
 assert(component.includes('router.push("/about/method")'));
 assert(component.includes('accessibilityRole="link"'));
});
ok('Hilfemodus verhindert versehentliche Navigation', () => {
 assert(component.includes('disabled={isHelpMode}'));
});
ok('Designpalette steuert Kontrast, kein neues hartes Farbschema', () => {
 assert(component.includes('backgroundColor: palette.action'));
 assert(component.includes('color: palette.actionText'));
 assert(!/#[0-9a-f]{6}/i.test(component));
});
ok('Entwicklungsstand bleibt bestehen, ungewünschte Bereiche sind entfernt', () => {
 assert(component.includes('MILESTONES'));
 for (const removed of ['PRINCIPLES','QUESTIONS','about.project.transparencyTitle','about.project.faqTitle']) assert(!component.includes(removed));
});
ok('Komponenten- und Katalogsyntax lassen sich übersetzen', () => {
 for(const [name,source] of [['ProjectOverview.tsx',component],['translations.ts',translations]]) {
   const script=ts.transpileModule(source,{fileName:name,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2020},reportDiagnostics:true});
   assert(!script.diagnostics?.some(d=>d.category===ts.DiagnosticCategory.Error), name);
 }
});
console.log(`${count}/${count} Projektmissions-Tests bestanden`);
