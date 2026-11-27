import assert from 'node:assert/strict';
import { findMajorDictionaryCandidatePools } from './majorGeneration.js';
const de = [['S','Z','ẞ'], ['T','D'],['N'],['M'],['R'],['L'],
  ['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
const en = [['S','Z'],['T','D'],['N'],['M'],['R'],['L'],
  ['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']];
const request = {language:'de',digits:de,values:[10,22,101]};
const all = findMajorDictionaryCandidatePools(request,new Set());
assert.equal(all.items.find(c=>c.value==='22')?.symbol,'Nonne');
assert.equal(all.items.find(c=>c.value==='10')?.symbol,'Tasse');
assert.equal(all.items.find(c=>c.value==='101')?.symbol,'Toast');
assert.ok(all.items.every(c=>c.source==='dictionary'));
assert.ok(all.items.filter(c=>c.value==='10').length <= 4);
assert.ok(all.items.filter(c=>c.value==='22').length <= 4);
const excluded = findMajorDictionaryCandidatePools(request,new Set(['nonne','tasse']));
assert.ok(!excluded.items.some(c=>['nonne','tasse'].includes(c.symbol.toLowerCase())));
const custom = de.map(row=>[...row]); custom[2]=['R'];custom[4]=['N'];
assert.equal(findMajorDictionaryCandidatePools({language:'de',digits:custom,values:[44]},new Set())
  .items.some(c=>c.symbol==='Nonne'),true,'mapping must be dynamic');
const english = findMajorDictionaryCandidatePools({language:'en',digits:en,values:[27]},new Set());
assert.ok(english.items.some(c=>c.symbol==='ink'));
const prefix = findMajorDictionaryCandidatePools({language:'en',digits:en,values:[101]},new Set());
assert.ok(prefix.items.every(c=>c.value==='101'));
console.log('M7.5: phoneme-aware candidate pools, language profiles, exclusions and limits passed.');
