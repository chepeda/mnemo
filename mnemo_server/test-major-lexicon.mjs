import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findMajorDictionarySuggestions, majorWordKey } from './majorGeneration.js';
const dictionary = JSON.parse(readFileSync(new URL('./majorLexiconData.json', import.meta.url), 'utf8'));
assert.ok(dictionary.de.length >= 450, 'Expect curated German nouns');
assert.ok(dictionary.en.length >= 450, 'Expect curated English nouns');
for (const language of ['de','en']) {
  const seen = new Set();
  for (const [word,sounds,reviewed] of dictionary[language]) {
    assert.match(word, /^[A-Za-zÄÖÜäöüß]+$/u);
    assert.ok(sounds.length > 0 && sounds.every(x => /^[A-Zẞ]+$/u.test(x)));
    assert.equal(typeof reviewed, 'boolean');
    assert.ok(!seen.has(majorWordKey(word)), `duplicate ${word}`);
    seen.add(majorWordKey(word));
  }
}
const de = [ ['S','Z','ẞ'], ['T','D'],['N'],['M'],['R'],['L'],
 ['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B'] ];
const deRequest = {language:'de', digits:de,values:[2,10,22,99,732,222]};
const first = findMajorDictionarySuggestions(deRequest, new Set());
assert.equal(first.items.find(x=>x.value==='22')?.symbol, 'Nonne');
assert.equal(first.items.find(x=>x.value==='10')?.symbol, 'Tasse');
assert.ok(first.remaining.includes(222));
assert.equal(new Set(first.items.map(x=>majorWordKey(x.symbol))).size,first.items.length);
const without = findMajorDictionarySuggestions(deRequest, new Set(['nonne','tasse']));
assert.ok(!without.items.some(x=>['Nonne','Tasse'].includes(x.symbol)));
const different = de.map(arr=>[...arr]);
different[2]=['R']; different[4]=['N'];
assert.equal(findMajorDictionarySuggestions({language:'de',digits:different,values:[44]},new Set()).items
  .some(item=>item.symbol==='Nonne'),true);
// English reading uses CMU phonemes rather than spelling (phone -> /f oʊ n/).
const en = [ ['S','Z'], ['T','D'],['N'],['M'],['R'],['L'],
 ['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B'] ];
assert.ok(dictionary.en.some(x=>x[0]==='phone' && x[1].join('')==='FN'));
console.log('M7.4: offline lexicon, custom assignments, collisions and pronunciation data passed.');
