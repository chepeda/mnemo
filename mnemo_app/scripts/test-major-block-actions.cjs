/** M7.2.1: each 100-number block has distinct regenerate / fill / clear controls. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
function evaluate(file, deps) {
  const js = ts.transpileModule(fs.readFileSync(path.join(root,file), 'utf8'), {
    fileName:file, compilerOptions:{ target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  vm.runInNewContext('(function(require,exports,AbortController,Set,Promise){'+js+'\n})',
    {AbortController,Set,Promise}, {filename:file})(id=>{
      if (!(id in deps)) throw new Error(`Unexpected ${id}`);
      return deps[id];
    },exports,AbortController,Set,Promise);
  return exports;
}
const saved=new Map();
const storage={__esModule:true,default:{
  async getItem(key){return saved.get(key)??null;},
  async setItem(key,v){saved.set(key,v);},
}};
const store=evaluate('src/services/majorListStorage.ts', {
  '@react-native-async-storage/async-storage':storage,
});
const pending=[];
const api={requestMajorSuggestions:({signal,values})=>new Promise((resolve,reject)=>{
  signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true});
  pending.push({values,resolve});
})};
const job=evaluate('src/services/majorGenerationJob.ts',{
  './majorApi':api,
  './majorAssignmentStorage':{loadMajorAssignment:async()=>({revision:0,digits:Array.from({length:10},()=>['X'])})},
  './majorListStorage':store,
  './listStorage':{loadStoredLists:async()=>[]},
  '../utils/majorPhonetics':{reviewedMajorFallbacks:()=>[],validateMajorCandidate:()=>({status:'verified',match:'exact'})},
});
const put=(value,symbol)=>({value:String(value),symbol,reviewed:true,assignmentRevision:0,source:'manual'});
const waitFor=async(check)=>{
  for(let i=0;i<100;i++) {
    if(check())return;
    await new Promise(r=>setTimeout(r,10));
  }
  throw Error('M7.2.1 timed out');
};
(async()=>{
  await store.saveMajorList('de',{'0':put(0,'See'),'1':put(1,'Tee'),'102':put(102,'Schuh')});
  // Fill requests blanks of block 0 only, leaving entries 0,1 and block 100 alone.
  assert.equal(job.startMajorGenerationJob({language:'de',start:0,mode:'fill'}),true);
  await waitFor(()=>pending.length===1);
  let p=pending.shift();
  assert.equal(p.values.length,98);
  assert.ok(!p.values.includes(0)&&!p.values.includes(1)&&!p.values.includes(102));
  assert.equal(job.startMajorGenerationJob({language:'de',start:100,mode:'regenerate'}),false);
  p.resolve({items:[{value:'2',symbol:'Henne',source:'dictionary'},{value:'0',symbol:'Haus',source:'dictionary'}],unfilled:[]});
  await waitFor(()=>job.getMajorGenerationJob().phase==='completed');
  let entries=await store.loadMajorList('de');
  assert.equal(entries['0'].symbol,'See');
  assert.equal(entries['2'].symbol,'Henne');
  assert.equal(entries['102'].symbol,'Schuh');
  // Regenerate requests ALL 100 positions of block 0, but must not replace
  // words edited manually while the dictionary request was in flight.
  assert.equal(job.startMajorGenerationJob({language:'de',start:0,mode:'regenerate'}),true);
  await waitFor(()=>pending.length===1);
  p=pending.shift();
  assert.equal(p.values.length,100);
  assert.equal(job.getMajorGenerationJob().mode,'regenerate');
  await store.updateMajorList('de',last=>({...last,'1':put(1,'Tau')}));
  p.resolve({items:[{value:'0',symbol:'Sofa',source:'dictionary'},{value:'1',symbol:'Tod',source:'dictionary'}],unfilled:[]});
  await waitFor(()=>job.getMajorGenerationJob().phase==='completed');
  entries=await store.loadMajorList('de');
  assert.equal(entries['0'].symbol,'Sofa');
  assert.equal(entries['1'].symbol,'Tau');
  assert.equal(entries['2'].symbol,'Henne');
  assert.equal(entries['102'].symbol,'Schuh');
  // An initially empty block is explicitly a "generate" job, not "regenerate".
  // Both modes still request the full range; the distinction is for the UI label.
  assert.equal(job.startMajorGenerationJob({language:'de',start:200,mode:'generate'}),true);
  await waitFor(()=>pending.length===1);
  p=pending.shift();
  assert.equal(p.values.length,100);
  assert.equal(job.getMajorGenerationJob().mode,'generate');
  p.resolve({items:[{value:'200',symbol:'Ruder',source:'dictionary'}],unfilled:[]});
  await waitFor(()=>job.getMajorGenerationJob().phase==='completed');
  assert.equal((await store.loadMajorList('de'))['200'].symbol,'Ruder');
  // A different block's fill must be scoped to that block and cancel safely.
  assert.equal(job.startMajorGenerationJob({language:'de',start:100,mode:'fill'}),true);
  await waitFor(()=>pending.length===1);
  p=pending.shift();
  assert.equal(p.values.length,99);
  assert.ok(!p.values.includes(102) && p.values.includes(100));
  job.cancelMajorGenerationJob();
  await waitFor(()=>job.getMajorGenerationJob().phase==='cancelled');
  assert.equal((await store.loadMajorList('de'))['102'].symbol,'Schuh');
  // Button on other blocks names the active block and the original action.
  const strings=fs.readFileSync(path.join(root,'src/i18n/translations.ts'),'utf8');
  for (const key of ['major.listCancelBlockGenerate','major.listCancelBlockRegenerate','major.listCancelBlockFill']) {
    assert.ok(strings.includes(key), `Missing translation ${key}`);
  }
  // Legacy generation service remains available for regression, but the MJ
  // editor now uses only an editable fixed default and no generation UI.
  const ui=fs.readFileSync(path.join(root,'src/app/major/list.tsx'),'utf8');
  assert.doesNotMatch(ui,/startMajorGenerationJob|mode1\.generateList|mode1\.fillRemaining/);
  assert.match(ui,/major\.catalogRestoreConfirm/);
  console.log('M7.15: legacy job-service regression and AI-free manual MJ editor passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
