import assert from 'node:assert/strict';
import { parseMajorGenerationRequest, findMajorDictionarySuggestions } from './majorGeneration.js';

const de = [['S','Z','ẞ'], ['T','D'],['N'],['M'],['R'],['L'],
  ['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
const en = [['S','Z'], ['T','D'],['N'],['M'],['R'],['L'],
  ['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']];
const payload = { start:0, values:[10,22,27],language:'de',digits:de,
  secondaryLanguage:'en', secondaryDigits:en,excludedSymbols:[] };
const request = parseMajorGenerationRequest(payload);
assert.equal(request.secondaryLanguage,'en');
const used = new Set();
const primary = findMajorDictionarySuggestions(request,used);
assert.equal(primary.items.find(x=>x.value==='22')?.symbol,'Nonne');
assert.equal(primary.items.find(x=>x.value==='10')?.symbol,'Tasse');
assert.ok(primary.remaining.includes(27));
const fallback = findMajorDictionarySuggestions({language:'en',digits:en,values:primary.remaining},used);
assert.equal(fallback.items.find(x=>x.value==='27')?.symbol,'ink');
// A manually changed English mapping must be honored.
const swapped = en.map(row=>[...row]); swapped[2]=['R']; swapped[4]=['N'];
const moved = findMajorDictionarySuggestions({language:'en',digits:swapped,values:[47]},new Set());
assert.ok(moved.items.some(x=>x.symbol.toLowerCase()==='ink'));
assert.throws(()=>parseMajorGenerationRequest({...payload,secondaryLanguage:'de'}));
assert.throws(()=>parseMajorGenerationRequest({...payload,secondaryDigits:de.map(row=>['P'])}));
assert.equal(parseMajorGenerationRequest({...payload, secondaryLanguage:undefined,secondaryDigits:undefined}).secondaryLanguage,null);
console.log('Major: primary DE priority, fallback EN and custom assignments passed.');
