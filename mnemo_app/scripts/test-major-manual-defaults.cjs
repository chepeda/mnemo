/* M7.15: no AI controls, one-time default initialization, manual choices and pairs.
   node scripts/test-major-manual-defaults.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname,'..');
function evaluate(file,deps){
  const code = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{
    fileName:file, compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  const exports={};
  vm.runInNewContext('(function(require,exports){'+code+'\n})',{}, {filename:file})((id)=>{
    if (!(id in deps)) throw Error('Unexpected dependency '+id);
    return deps[id];
  },exports);
  return exports;
}
const digitDE=[['S','Z','ẞ'],['T','D'],['N'],['M'],['R'],['L'],['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
const digitEN=[['S','Z'],['T','D'],['N'],['M'],['R'],['L'],['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']];
const assignment=(lang)=>({schemaVersion:1,revision:lang==='de'?9:2,digits:lang==='de'?digitDE:digitEN});
const catalog = evaluate('src/services/majorDefaultCatalog.ts', {
  '../data/majorDefaultCatalogData.js':{__esModule:true,default:require('../src/data/majorDefaultCatalogData.js')},
});
const marker = new Map();
let list = {'22':{value:'22',symbol:'Meine Nonne',wordLanguage:'de',reviewed:true,source:'manual',assignmentRevision:9}};
let updateCount=0;
const storage={__esModule:true,default:{getItem:async k=>marker.get(k)??null,setItem:async(k,v)=>{marker.set(k,v)}}};
const store={
  loadMajorList:async lang=>lang==='de'?list:{},
  updateMajorList:async(lang,callback)=>{assert.equal(lang,'de');updateCount++;list=await callback(list);return list},
  majorNumberSymbolSet:()=>new Set(),
  majorWordKey: word=>word.trim().toLowerCase(),
};
const init=evaluate('src/services/majorDefaultInitialization.ts',{
  '@react-native-async-storage/async-storage':storage,
  './majorAssignmentStorage':{defaultMajorAssignments:lang=>lang==='de'?digitDE:digitEN,loadMajorAssignment:async lang=>assignment(lang)},
  './majorDefaultCatalog':catalog,
  './majorListStorage':store,
  './listStorage':{loadStoredLists:async()=>[]},
});
(async()=>{
  const seeded=await init.initializeMajorDefaultsOnce('de',true);
  assert.equal(Object.keys(seeded).length,1000,'all positions seeded with fallback');
  assert.equal(seeded['22'].symbol,'Meine Nonne','pre-existing user choice wins');
  assert.equal(seeded['333'].kind,'two_word_reserve','2+1 stays structured');
  assert.equal(seeded['216'].symbol,'Handschuh','documented boundary is preserved');
  assert.equal(seeded['416'].symbol,'Radschraube','documented boundary is preserved');
  assert.equal(updateCount,1);
  delete list['333']; // deliberate manual deletion
  await init.initializeMajorDefaultsOnce('de',true);
  assert.equal(list['333'],undefined,'a manual deletion must not be refilled on next visit');
  assert.equal(updateCount,1,'automatic provisioning must run once');
  const en=await init.initializeMajorDefaultsOnce('en',true);
  assert.equal(Object.keys(en).length,0,'DE-first catalog is not mislabelled as EN-only default');

  const phonetic={validateMajorCandidate:(word,number,language)=>{
    const codes={de:{'Nonne':22,'Mumie':33,'Oma':3,'Henne':2},en:{'ink':27}};
    return {status:'needsReview',match:codes[language][word]===number?'exact':'none'};
  }};
  const manual=evaluate('src/services/majorManualEntry.ts',{'../utils/majorPhonetics':phonetic});
  const de=assignment('de'), enDigits=assignment('en');
  const n=manual.buildManualMajorEntry('Nonne',22,'de',de,'en',enDigits);
  assert.equal(n.wordLanguage,'de');
  assert.equal(n.source,'manual');
  const e=manual.buildManualMajorEntry('ink',27,'de',de,'en',enDigits);
  assert.equal(e.wordLanguage,'en','manual input can switch to fallback language');
  const pair=manual.buildManualMajorEntry('Mumie + Oma',333,'de',de,'en',enDigits);
  assert.equal(pair.kind,'two_word_reserve');
  assert.deepEqual(Array.from(pair.parts,part=>part.value),[33,3]);
  const assess=(word,value,secondaryLanguage='en',secondary=enDigits)=>
    manual.assessManualMajorEntry(word,value,'de',de,secondaryLanguage,secondary);
  assert.equal(assess('Nonne',22).soundMatches,true);
  assert.equal(assess('ink',27).soundMatches,true);
  assert.equal(assess('Mumie + Oma',333).soundMatches,true);
  const wrongPair=assess('Mumie + Henne',333);
  assert.equal(wrongPair.soundMatches,false,'wrong second anchor warns');
  assert.equal(wrongPair.entry.kind,'two_word_reserve');
  assert.equal(wrongPair.entry.symbol,'Mumie + Henne');
  assert.deepEqual(Array.from(wrongPair.entry.parts,part=>part.value),[33,3]);
  const exception=assess('ink',27,null,null);
  assert.equal(exception.soundMatches,false,'disabled fallback still warns');
  assert.equal(exception.entry.symbol,'ink');
  assert.equal(exception.entry.wordLanguage,'de');
  assert.equal(manual.buildManualMajorEntry('ink',27,'de',de,null,null).symbol,'ink');
  assert.equal(assess('Nonne',21).soundMatches,false);
  assert.equal(assess('Nonne',21).entry.symbol,'Nonne');
  assert.equal(assess('Mumie +',333).entry.kind,'single','incomplete pair keeps the typed text');
  assert.equal(assess('Mumie +',333).soundMatches,false);
  assert.equal(assess('   ',21),null);
  assert.equal(assess('Nonne',1000),null);

  // Exercise the real storage implementation and reload manual exceptions.
  const actualStore=evaluate('src/services/majorListStorage.ts',{
    '@react-native-async-storage/async-storage':storage,
  });
  await actualStore.updateMajorList('de',previous=>({...previous,
    '27':exception.entry,'333':wrongPair.entry,
  }));
  const reloaded=await actualStore.loadMajorList('de');
  assert.equal(reloaded['27'].symbol,'ink');
  assert.equal(reloaded['333'].symbol,'Mumie + Henne');
  assert.equal(assess(reloaded['27'].symbol,27,null,null).soundMatches,false);
  assert.equal(assess(reloaded['333'].symbol,333).soundMatches,false);
  assert.equal(actualStore.majorSymbolConflict('INK','28',reloaded,new Set()),true);
  assert.equal(actualStore.majorSymbolConflict('ink','27',reloaded,new Set()),false);
  assert.equal(actualStore.majorSymbolConflict('ink','27',reloaded,new Set(['ink'])),true);

  // Also check the real local sound encoder, not only the stub above.
  const realPhonetics=evaluate('src/utils/majorPhonetics.ts',{
    '../data/majorLexiconData.js':{__esModule:true,default:require('../src/data/majorLexiconData.js')},
    '../data/majorLexiconExtraData.js':{__esModule:true,default:require('../src/data/majorLexiconExtraData.js')},
  });
  const realManual=evaluate('src/services/majorManualEntry.ts',{
    '../utils/majorPhonetics':realPhonetics,
  });
  const realAssess=(word,value)=>realManual.assessManualMajorEntry(word,value,'de',de,null,null);
  assert.equal(realAssess('Puppe',99).soundMatches,true);
  const realException=realAssess('Puppe',21);
  assert.equal(realException.soundMatches,false);
  await actualStore.updateMajorList('de',previous=>({...previous,'21':realException.entry}));
  const persisted=await actualStore.loadMajorList('de');
  assert.equal(persisted['21'].symbol,'Puppe');
  assert.equal(realAssess(persisted['21'].symbol,21).soundMatches,false);

  const ui=fs.readFileSync(path.join(root,'src/app/major/list.tsx'),'utf8');
  for(const disallowed of ['startMajorGenerationJob','cancelMajorGenerationJob','generationJob','mode1.fillRemaining','major.listNew','mode1.regenerateList','major.reportShow']){
    assert.ok(!ui.includes(disallowed),'AI control must be absent from MJ screen: '+disallowed);
  }
  assert.match(ui,/major\.catalogRestoreConfirm/,'explicit reset confirmation remains');
  assert.match(ui,/initializeMajorDefaultsOnce/,'standard list loaded on first visit');
  assert.match(ui,/major\.listBlockCount/,'saved-word counter remains');
  assert.match(ui,/existing\?\.source === "manual"/,'saved manual exceptions keep the warning');
  assert.match(ui,/assessManualMajorEntry\(candidate, item, language, profile,/);
  assert.match(ui,/\?\.soundMatches/);
  assert.match(ui,/const proposed = manualEntry\(symbol, Number\(key\), assignment\);/);
  assert.match(ui,/next\[key\] = proposed;/);
  console.log('M7.15: default initialization, manual edits, two-word reserves and AI-free MJ UI passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
