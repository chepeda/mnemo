/** M7 regression tests for new normal-number/MJ collisions and editable sounds.
 * Run: node --experimental-strip-types scripts/test-major-integration.cjs
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { findNewNumberMajorCollision } = require(path.resolve(__dirname, '../src/utils/majorNumberCollisions.ts'));
const { encodeMajorWord, validateMajorCandidate, isPoorMajorMnemonic } = require(path.resolve(__dirname, '../src/utils/majorPhonetics.ts'));

const words = new Set(['tasse', 'cup', 'henne']); // Union of DE and EN MJ words.
const normal = (id, value, symbol) => ({
  id, listType: 'numbers', subtype: 'zeroToHundred', name: 'Normal',
  createdAt: '2026-11-20', items: [{id: `${id}:${value}`, value: String(value), mnemonics: [symbol]}],
});
const other = (symbol) => ({
  ...normal('science-list', '10', symbol), listType: 'science', subtype: 'mathematicalSymbols',
});
assert.deepEqual(findNewNumberMajorCollision([], [normal('new', 10, ' Tasse ')], words), {symbol:'Tasse', number:'10'});
assert.deepEqual(findNewNumberMajorCollision([], [normal('new', 7, 'CUP')], words), {symbol:'CUP', number:'7'});
assert.equal(findNewNumberMajorCollision([], [normal('new', 10, 'Gabel')], words), null);
assert.equal(findNewNumberMajorCollision([], [other('Tasse')], words), null, 'science may duplicate MJ');
const prior = normal('existing', 10, 'Tasse');
assert.equal(findNewNumberMajorCollision([prior], [prior, other('Cup')], words), null, 'preserve legacy duplicates');
assert.deepEqual(findNewNumberMajorCollision([prior], [normal('existing', 11, 'Tasse')], words),
  {symbol:'Tasse', number:'11'}, 'moving a word to a different item is a new association');
assert.equal(findNewNumberMajorCollision([prior], [normal('existing', 10, 'Tasse')], new Set()), null);

const de = [["S","Z","ẞ"],["T","D"],["N"],["M"],["R"],["L"],["SCH","CH","J"],["K","G","CK"],["F","V","W"],["P","B"]];
const custom = de.map((group) => [...group]);
custom[5] = custom[5].filter((sound) => sound !== 'L');
custom[9] = custom[9].filter((sound) => sound !== 'P');
custom[5].push('P'); custom[9].push('L');
assert.equal(isPoorMajorMnemonic('Lee'), false, 'Lee is not rejected solely due to spelling');
assert.equal(encodeMajorWord('Lee', 'de', custom).code, '9');
assert.equal(validateMajorCandidate('Lee', 9, 'de', custom).decision, 'review', 'name is NOT auto-reviewed');
assert.equal(validateMajorCandidate('Lee', 9, 'de', de).match, 'none', 'uses actual user assignment');
assert.equal(validateMajorCandidate('em', 3, 'de', de).decision, 'rejected');
assert.equal(validateMajorCandidate('en', 2, 'de', de).decision, 'rejected');
assert.equal(validateMajorCandidate('Puppe', 99, 'de', de).decision, 'accepted');
assert.equal(validateMajorCandidate('Kaminofen', 732, 'de', de).match, 'prefix');
console.log('M7: collision + custom-sounds tests passed.');
