/** M7.5: several candidates per digit and one app-informed targeted retry. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function evaluate(file, deps) {
  const compiled = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), {
    fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText;
  const exports = {};
  vm.runInNewContext('(function(require,exports,AbortController,Map,Set,Promise,console){'+compiled+'\n})',
    {AbortController,Map,Set,Promise,console},{filename:file})(id=>{
      if(!(id in deps))throw Error(`Unexpected dependency: ${id}`);
      return deps[id];
    },exports,AbortController,Map,Set,Promise,console);
  return exports;
}
const database = new Map();
const storage={__esModule:true,default:{
  async getItem(key){return database.get(key)??null;},
  async setItem(key,value){database.set(key,value);},
}};
const store=evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage':storage,
});
const requests=[];
let completeRetry;
const api={requestMajorSuggestions:async(args)=>{
  requests.push(args);
  if(requests.length===1) return {items:[
    {value:'100',symbol:'Bogus',language:'de',source:'dictionary'},
    {value:'101',symbol:'Longish',language:'de',source:'dictionary'},
    {value:'101',symbol:'Toast',language:'de',source:'dictionary'},
    {value:'102',symbol:'Copy',language:'de',source:'dictionary'},
    {value:'107',symbol:'Nonsense',language:'de',source:'dictionary'},
    {value:'107',symbol:'ink',language:'en',source:'dictionary'},
  ],unfilled:['103']};
  return new Promise(resolve=>{completeRetry=resolve;});
}};
const sounds=Array.from({length:10},()=>['X']);
const job=evaluate('src/services/majorGenerationJob.ts', {
  './majorApi':api,
  './majorAssignmentStorage':{loadMajorAssignment:async(language)=>({revision:language==='de'?1:2,digits:sounds})},
  './majorListStorage':store,
  './listStorage':{loadStoredLists:async()=>[{listType:'numbers',items:[{mnemonics:['Copy']}]}]},
  '../utils/majorPhonetics':{
    reviewedMajorFallbacks:()=>[],
    validateMajorCandidate:(symbol,value,language)=>({
      status:'verified',
      match: (symbol==='Toast'&&value===101) || (symbol==='Longish'&&value===101)
        ? symbol==='Toast'?'exact':'prefix'
        : (symbol==='ink'&&value===107&&language==='en') ||
          (symbol==='NewWord'&&value===100) || (symbol==='Fresh'&&value===102)
          ? 'exact' : 'none',
    }),
  },
});
async function until(fn){for(let i=0;i<150;i++){
  if(fn())return;
  await new Promise(r=>setTimeout(r,10));
}throw Error('M7.5 test timeout');}
(async()=>{
  assert.equal(job.startMajorGenerationJob({language:'de',secondaryLanguage:'en',start:100,mode:'fill'}),true);
  await until(()=>requests.length===2 && !!completeRetry);
  assert.deepEqual(Array.from(requests[1].values).sort((a,b)=>a-b),[100,102,103],
    'retry only phonetic failures, duplicates and truly missing words');
  assert.ok(requests[1].excludedSymbols.includes('Bogus'),'avoid repeating rejected proposals');
  // The user edits 102 while the second request runs. It must not be replaced.
  await store.updateMajorList('de', latest => ({...latest,'102':{
    value:'102',symbol:'HandEdit',reviewed:true,assignmentRevision:1,source:'manual',
  }}));
  completeRetry({items:[
    {value:'100',symbol:'NewWord',source:'dictionary',language:'de'},
    {value:'102',symbol:'Fresh',source:'dictionary',language:'de'},
  ],unfilled:['103']});
  await until(()=>job.getMajorGenerationJob().phase==='completed');
  const entries=await store.loadMajorList('de');
  assert.equal(entries['100'].symbol,'NewWord');
  assert.equal(entries['101'].symbol,'Toast','prefer exact dictionary match over prefix match');
  assert.equal(entries['102'].symbol,'HandEdit','never overwrite concurrent manual edits');
  assert.equal(entries['107'].symbol,'ink','English fallback accepted');
  assert.equal(entries['107'].wordLanguage,'en');
  const report=job.getMajorGenerationJob().diagnostics;
  assert.equal(report.retryNumbers,3);
  assert.equal(report.unfilledByReason['103'],'noCandidate');
  assert.equal(report.unfilledByReason['102'],'edited');
  assert.equal(report.savedDictionary,3);
  assert.equal(entries['100'].source,'dictionary');
  console.log('M7.5: alternate candidates, targeted retry, priorities, diagnostics and manual-edit protection passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
