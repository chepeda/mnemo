/** M7.4.1: preferred DE with automatic EN fallbacks stored in one MJ list. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function evaluate(file, deps) {
  const compiled = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), {
    fileName: file, compilerOptions: {module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  const exports = {};
  const requireMock = (id) => {
    if (!(id in deps)) throw new Error(`Unexpected dependency: ${id}`);
    return deps[id];
  };
  vm.runInNewContext('(function(require,exports,AbortController,Map,Set,Promise){'+compiled+'\n})',
    { AbortController, Map, Set, Promise }, { filename: file })(requireMock,exports,AbortController,Map,Set,Promise);
  return exports;
}
const records = new Map();
const storage = {__esModule:true, default:{
  async getItem(k){return records.get(k)??null;},
  async setItem(k,v){records.set(k,v);},
}};
const store = evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage':storage,
});
const de = [['S','Z','ẞ'], ['T','D'],['N'],['M'],['R'],['L'],
  ['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
const en = [['S','Z'], ['T','D'],['N'],['M'],['R'],['L'],
  ['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']];
let lastRequest;
const job = evaluate('src/services/majorGenerationJob.ts', {
  './majorApi':{requestMajorSuggestions:async(args)=>{
    lastRequest=args;
    return {items:[
      {value:'22',symbol:'Nonne',source:'dictionary',language:'de'},
      {value:'27',symbol:'ink',source:'dictionary',language:'en'},
    ],unfilled:[]};
  }},
  './majorAssignmentStorage':{loadMajorAssignment:async (language)=>({revision:language==='de'?1:2,digits:language==='de'?de:en})},
  './majorListStorage':store,
  './listStorage':{loadStoredLists:async()=>[]},
  '../utils/majorPhonetics':{reviewedMajorFallbacks:()=>[], validateMajorCandidate:(symbol,target,language)=>({status:'verified',match: (symbol==='ink'&&target===27&&language==='en')||(symbol==='Nonne'&&target===22&&language==='de')?'exact':'none'})},
});
(async()=>{
  assert.equal(job.startMajorGenerationJob({language:'de',secondaryLanguage:'en',start:0,mode:'fill'}),true);
  for(let i=0;i<200 && job.getMajorGenerationJob().phase==='running';i++) await new Promise(r=>setTimeout(r,10));
  assert.equal(job.getMajorGenerationJob().phase,'completed');
  assert.equal(lastRequest.secondaryLanguage,'en');
  assert.deepEqual(Array.from(lastRequest.secondaryDigits[2]),['N']);
  const stored=await store.loadMajorList('de');
  assert.equal(stored['22'].symbol,'Nonne');
  assert.equal(stored['22'].wordLanguage,'de');
  assert.equal(stored['22'].assignmentRevision,1);
  assert.equal(stored['27'].symbol,'ink');
  assert.equal(stored['27'].wordLanguage,'en');
  assert.equal(stored['27'].assignmentRevision,2);
  const enSaved=await store.loadMajorList('en');
  assert.equal(Object.keys(enSaved).length,0,'do not overwrite the old separate EN list');
  const ui=fs.readFileSync(path.join(root,'src/app/major/list.tsx'),'utf8');
  assert.match(ui,/const language = settings.majorSystemLanguage;/);
  assert.match(ui,/major\.listFallbackLanguage/);
  console.log('M7.15: retained legacy bilingual job-service regression passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
