const assert = require('node:assert/strict');
const path = require('node:path');
const lex = require(path.resolve(__dirname,'../src/data/majorLexiconData.js'));
const extraClient = require(path.resolve(__dirname,'../src/data/majorLexiconExtraData.js'));
assert.ok(lex.en.length > 0 && lex.de.length > 0);
assert.ok(extraClient.en.length >= 500 && extraClient.de.length >= 300);

const { validateMajorCandidate }=require(path.resolve(__dirname,'../src/utils/majorPhonetics.ts'));
const de = [['S','Z','ẞ'],['T','D'],['N'],['M'],['R'],['L'],['SCH','CH','J'],['K','G','CK'],['F','V','W'],['P','B']];
assert.equal(validateMajorCandidate('Nonne',22,'de',de).decision,'accepted');
assert.equal(validateMajorCandidate('Tasse',10,'de',de).decision,'accepted');
const swapped=de.map(x=>[...x]); swapped[2]=['R'];swapped[4]=['N'];
assert.equal(validateMajorCandidate('Nonne',44,'de',swapped).decision,'accepted');
assert.equal(validateMajorCandidate('Nonne',22,'de',swapped).match,'none');
const entry=lex.en.find(row=>row[0]==='phone');
assert.deepEqual(entry[1], ['F','N']);
console.log('M7.4: local curated inventory and assignment-dependent client validation passed.');
