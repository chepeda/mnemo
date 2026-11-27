/* M5 – Node 22+ (TypeScript type stripping):
   node --experimental-strip-types scripts/test-major-phonetics.cjs
*/
const assert = require("node:assert/strict");
const path = require("node:path");
const { encodeMajorWord, validateMajorCandidate, reviewedMajorFallbacks, isPoorMajorMnemonic } = require(path.resolve(__dirname, "../src/utils/majorPhonetics.ts"));
  const de = [["S","Z","ẞ"],["T","D"],["N"],["M"],["R"],["L"],["SCH","CH","J"],["K","G","CK"],["F","V","W"],["P","B"]];
  const en = [["S","Z"],["T","D"],["N"],["M"],["R"],["L"],["SH","CH","J"],["K","G","CK","Q"],["F","V"],["P","B"]];
  for (const word of ["Po", "Papa", "Puppe", "Pappe", "Suppe", "Papier", "Mappe"]) {
    const code = { Po:"9", Papa:"99", Puppe:"99", Pappe:"99", Suppe:"09", Papier:"994", Mappe:"39" }[word];
    assert.equal(encodeMajorWord(word, "de", de).code, code, word);
  }
  assert.equal(encodeMajorWord("Papa", "de", de).status, "verified");
  assert.equal(validateMajorCandidate("Kamin",732,"de",de).decision,"accepted");
  assert.equal(validateMajorCandidate("Kaminofen",732,"de",de).priority,2);
  assert.equal(validateMajorCandidate("Kaminofen",73,"de",de).match,"none");
  assert.equal(validateMajorCandidate("Papier",994,"de",de).decision,"review");
  assert.equal(validateMajorCandidate("Puppe",999,"de",de).decision,"rejected");
  assert.equal(validateMajorCandidate("Puppe",99,"de",de).decision,"accepted");
  assert.equal(encodeMajorWord("Papier-Papa", "de", de).status, "invalid");
  assert.equal(encodeMajorWord("phone", "en", en).code,"82");
  assert.equal(encodeMajorWord("knight", "en", en).code,"21");
  assert.equal(encodeMajorWord("puppy", "en", en).code,"99");
  assert.equal(encodeMajorWord("unknownword", "en", en).status,"needsReview");
  assert.equal(validateMajorCandidate("unknownword",99,"en",en).decision,"review");
  const customized = de.map(row=>[...row]); customized[0] = customized[0].filter(t=>t!=="S"); customized[5].push("S");
  assert.equal(encodeMajorWord("Suppe", "de", customized).code,"59");
  const withoutP = de.map(row=>row.filter(t=>t!=="P"));
  assert.equal(encodeMajorWord("Puppe", "de", withoutP).status,"invalid");
  assert.equal(validateMajorCandidate("Henne", 2, "de", de).decision, "accepted");
  assert.equal(validateMajorCandidate("Heim", 3, "de", de).decision, "accepted");
  assert.equal(validateMajorCandidate("Tasse", 10, "de", de).decision, "accepted");
  assert.equal(isPoorMajorMnemonic("Em"), true);
  assert.equal(validateMajorCandidate("em", 3, "de", de).decision, "rejected");
  assert.equal(validateMajorCandidate("en", 2, "de", de).decision, "rejected");
  assert.ok(reviewedMajorFallbacks(2, "de", de).includes("henne"));
  assert.ok(reviewedMajorFallbacks(3, "de", de).includes("heim"));
  assert.ok(reviewedMajorFallbacks(10, "de", de).includes("tasse"));
  assert.ok(!reviewedMajorFallbacks(10, "en", en).includes("tasse"));
  for (let number = 0; number <= 9; number++) {
    assert.ok(reviewedMajorFallbacks(number, "de", de).length > 0, `German fallback ${number}`);
  }
  assert.ok(reviewedMajorFallbacks(11, "de", de).includes("tüte"));
  const swapped = de.map(row => [...row]); swapped[0] = swapped[0].filter(t => t !== "S"); swapped[5].push("S");
  assert.ok(!reviewedMajorFallbacks(10, "de", swapped).includes("tasse"));
  console.log("M5/M6.1: alle Tests bestanden.");
