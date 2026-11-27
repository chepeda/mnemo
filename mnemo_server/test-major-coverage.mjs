/** M7.6: supplementary visual nouns must materially improve offline coverage. */
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {findMajorDictionaryCandidatePools, majorWordKey, majorTargetPatterns} from './majorGeneration.js';
const base = JSON.parse(readFileSync(new URL('./majorLexiconData.json', import.meta.url),'utf8'));
const added = JSON.parse(readFileSync(new URL('./majorLexiconExtraData.json', import.meta.url),'utf8'));
const assignments = {
  de:[['S','Z','ẞ'],['T','D'],['N'],['M'],['R'],['L'],['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']],
  en:[['S','Z'],['T','D'],['N'],['M'],['R'],['L'],['SH','CH','J'],['K','G','CK','Q'],['F','V'],['P','B']],
};
for (const language of ['de','en']) {
  assert.ok(added[language].length >= (language==='de'?300:500), 'Expected supplementary curated words');
  const seen = new Set(base[language].map(([word]) => majorWordKey(word)));
  for (const [word,sounds,reviewed] of added[language]) {
    assert.match(word,/^[a-zäöüß]+$/iu);
    assert.ok(sounds.length>0 && sounds.every(sound=>/^[A-Zẞ]+$/u.test(sound)));
    assert.equal(reviewed,false,'Unverified new pronunciations must not be flagged as reviewed');
    assert.ok(!seen.has(majorWordKey(word)), `Duplicate entry: ${word}`);
    seen.add(majorWordKey(word));
  }
}

const patterns = majorTargetPatterns(['100','271'], {digits:assignments.de,secondaryDigits:assignments.en});
assert.deepEqual(patterns[0].preferred,[['T','D'],['S','Z','ẞ'],['S','Z','ẞ']]);
assert.deepEqual(patterns[1].fallback,[['N'],['K','G','CK','Q'],['T','D']]);

// Coverage is phonetic-code coverage, NOT a promise that every noun will be
// selected: existing symbols, duplicates and user-edited assignments matter.
const values = Array.from({length:100},(_,i)=>100+i);
const de = findMajorDictionaryCandidatePools({language:'de',digits:assignments.de,values},new Set());
const en = findMajorDictionaryCandidatePools({language:'en',digits:assignments.en,values:de.missing},new Set());
const possible = 100-en.missing.length;
assert.ok(possible>=55,`Offline 100-199 coverage regressed: ${possible}/100`);
console.log(`M7.6: ${added.de.length+added.en.length} extra nouns; offline 100–199 coverage ${possible}/100; checks passed.`);
