const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { registerHooks } = require("node:module");
const { checkTrainingAlphabets } = require("./check-training-alphabets.mjs");

const mockStorage = "data:text/javascript," + encodeURIComponent(
  "export const values = new Map(); export default {" +
  "getItem: async key => values.get(key) ?? null," +
  "setItem: async (key, value) => { values.set(key, value); } };"
);
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@react-native-async-storage/async-storage") {
      return { shortCircuit: true, url: mockStorage, format: "module" };
    }
    try { return nextResolve(specifier, context); } catch (error) {
      if (!specifier.startsWith(".") || error.code !== "ERR_MODULE_NOT_FOUND") throw error;
      return nextResolve(specifier + ".ts", context);
    }
  },
  load(url, context, nextLoad) {
    if (/\/(?:trainingAlphabets|letterPhonetics)\.json$/.test(url)) {
      return { shortCircuit: true, format: "module", source: "export default " + readFileSync(new URL(url), "utf8") };
    }
    return nextLoad(url, context);
  },
});

const training = "../src/services/training/";
const { createTrainingSnapshot } = require(training + "createTrainingSnapshot.ts");
const { loadTrainingSources } = require(training + "loadTrainingSources.ts");
const { regularTrainingSources, majorTrainingSource } = require(training + "trainingSources.ts");
const { createRecallQuestions, startRecall, submitRecallAnswer, nextRecall, retryRecall, revealRecallAnswer, finishRepetition, recallAvailability, matchesRecallAnswer } = require(training + "listTrainerEngine.ts");
const { difficultyAt, difficultyProfiles, defaultTimings, isSurvivalTiming, survivalConfigurationKey } = require(training + "difficultyProfiles.ts");
const { classicAlphabet, classicSystems, passwordGroups, generateSequence, firstDifference, matchesSequence } = require(training + "sequenceGenerator.ts");
const { createRun, startRound, advanceDeadline, enterRecall, interruptMemorization, submitRecall } = require(training + "survivalEngine.ts");
const { recordTraining, loadSurvivalBest, hasSeenPasswordTutorial, markPasswordTutorialSeen } = require(training + "trainingStorage.ts");
const { initializeMajorDefaultsOnce } = require("../src/services/majorDefaultInitialization.ts");
const { MODE1_DRAWER_TREE } = require("../src/config/mode1DrawerTree.ts");
const { defaultRecall, defaultSurvival, loadTrainingPreferences, saveTrainingPreferences, loadRecallSelection, saveRecallSelection, loadRecallVariant, saveRecallVariant } = require(training + "trainingPreferences.ts");
const { trainingDrawerAncestors, canonicalTrainingSubtypes, recallModeSources, resolveRecallMode, recallVariants, fixedRecallDirection } = require("../src/config/trainingNavigation.ts");
const { translate } = require("../src/i18n/translations.ts");

let seed = 127;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const config = { direction: "forward", order: "original", scope: "all", repeatIncorrect: true };
const saved = (listType, subtype, items) => ({ id: subtype, name: subtype, listType, subtype, items, createdAt: "2026-01-01" });
const entry = (value, mnemonics, sharedOperatorKey) => ({ id: value, value, mnemonics, sharedOperatorKey });

execFileSync(process.execPath, ["scripts/generate-training-alphabets.mjs", "--check"]);
const alphabetLf = '{\n  "greekLowercase": ["α", "β"]\n}\n';
const alphabetCrlf = alphabetLf.replaceAll("\n", "\r\n");
checkTrainingAlphabets(alphabetLf, alphabetLf);
checkTrainingAlphabets(alphabetCrlf, alphabetLf);
checkTrainingAlphabets(alphabetLf, alphabetCrlf);
assert.throws(() => checkTrainingAlphabets(alphabetCrlf.replace("β", "b"), alphabetLf), { code: "ERR_ASSERTION" });
assert.throws(() => checkTrainingAlphabets(alphabetCrlf.replace('"α", "β"', '"β", "α"'), alphabetLf), { code: "ERR_ASSERTION" });

const leaves = nodes => nodes.flatMap(node => node.children ? leaves(node.children) : (node.subtype ? [node] : []));
const allLists = leaves(MODE1_DRAWER_TREE).map(node => saved(node.listType, node.subtype, [entry("01", ["cue"])]));
assert.deepEqual(regularTrainingSources(allLists, "en", "allOff").map(source => source.subtype), allLists.map(list => list.subtype));
assert.deepEqual(canonicalTrainingSubtypes, allLists.map(list => list.subtype));
assert.deepEqual(recallModeSources("general"), ["major", ...canonicalTrainingSubtypes]);
assert.deepEqual(recallModeSources("major"), ["major"]);
assert.deepEqual(recallModeSources("zeroToHundred"), ["zeroToHundred"]);
assert.deepEqual(recallModeSources("thousands"), ["thousands"]);
assert.deepEqual(recallModeSources("allNumbers"), ["zeroToHundred", "thousands"]);
assert.deepEqual(recallModeSources("letters"), ["latinUppercase", "latinLowercase", "greekUppercase", "greekLowercase", "hebrew", "hiragana", "katakana"]);
assert.deepEqual(recallModeSources("specialCharacters"), ["specialCharacters"]);
assert.deepEqual(recallModeSources("science"), ["mathematicalSymbols", "physicalSymbols", "chemicalSymbols"]);
assert.deepEqual(recallModeSources("it"), ["itSymbols", "codingSyntax", "bashCommands", "gitBashCommands", "pythonFunctions"]);
assert.equal(resolveRecallMode("allNumbers"), "allNumbers");
assert.equal(resolveRecallMode("numbers"), "numbers");
assert.deepEqual(recallVariants.numbers, ["zeroToHundred", "thousands", "allNumbers"]);
assert.deepEqual(recallVariants.letters, ["letters", "latinUppercase", "latinLowercase", "allLatin",
  "greekUppercase", "greekLowercase", "allGreek", "hebrew", "hiragana", "katakana", "allKana"]);
assert.equal(fixedRecallDirection("letters"), "reverse");
assert.equal(fixedRecallDirection("allNumbers"), undefined);
for (const variant of recallVariants.letters.slice(1)) {
  assert.equal(fixedRecallDirection(variant), "forward");
  assert.deepEqual(recallModeSources(variant), ({
    allLatin: ["latinUppercase", "latinLowercase"], allGreek: ["greekUppercase", "greekLowercase"],
    allKana: ["hiragana", "katakana"],
  })[variant] ?? [variant]);
}
assert.equal(resolveRecallMode("constructor"), "general");
assert.equal(resolveRecallMode(["thousands"]), "general");

const ordinaryNumbers = regularTrainingSources([
  saved("numbers", "thousands", Array.from({ length: 8 }, (_, index) => entry(String(1000 * (index + 1)), ["thousands-" + index]))),
  saved("numbers", "zeroToHundred", Array.from({ length: 8 }, (_, index) => entry(String(index).padStart(2, "0"), ["small-" + index]))),
], "en", "allOff");
const numberId = question => question.source.subtype;
const combined = createRecallQuestions(createTrainingSnapshot(ordinaryNumbers, { ...config, scope: 10 }), random);
assert.equal(combined.length, 10);
assert.deepEqual(combined.map(numberId), [...Array(8).fill("zeroToHundred"), ...Array(2).fill("thousands")]);
assert.ok(combined.every(question => question.options.length === 4 &&
  question.options.every(word => word.startsWith(numberId(question) === "thousands" ? "thousands-" : "small-"))));
const mixedNumbers = createRecallQuestions(createTrainingSnapshot(ordinaryNumbers, { ...config, order: "random", scope: 10 }), random);
assert.equal(mixedNumbers.length, 10);
assert.equal(new Set(mixedNumbers.map(numberId)).size, 2);
assert.notDeepEqual(mixedNumbers.map(numberId), combined.map(numberId));
const reversedNumbers = createRecallQuestions(createTrainingSnapshot(ordinaryNumbers, { ...config, direction: "reverse" }), random);
assert.ok(reversedNumbers.every(question => question.kind === "numeric"));
assert.ok(matchesRecallAnswer(reversedNumbers[0], "00"));
assert.ok(!matchesRecallAnswer(reversedNumbers[0], "0"));

const letterSources = regularTrainingSources([
  saved("letters", "latinUppercase", [entry("B", ["Biene"]), entry("A", ["shared"])]),
  saved("letters", "latinLowercase", [entry("b", ["Bär"]), entry("a", ["SHARED"])]),
  saved("letters", "greekUppercase", [entry("Β", ["Banane"])]),
  saved("letters", "greekLowercase", [entry("β", ["Besen"])]),
  saved("letters", "hebrew", [entry("ב", ["Ball"]), entry("ך", ["Koffer"])]),
  saved("letters", "specialCharacters", [entry("(", ["Iglu"]), entry(")", ["Iglu"]), entry("\\", ["Schlitten"])]),
], "de", "allOff");
const phonetic = createTrainingSnapshot(letterSources, config, true);
assert.equal(phonetic.configuration.direction, "reverse");
const phoneticQuestions = createRecallQuestions(phonetic, random);
assert.ok(phoneticQuestions.every(question => question.kind === "choice" && new Set(question.options).size === 4));
assert.ok(!phoneticQuestions.some(question => /^(?:shared|Iglu)$/i.test(question.prompt)));
const bee = phoneticQuestions.find(question => question.prompt === "Biene");
assert.equal(bee.answers[0].value, "B");
assert.ok(bee.options.every(value => ["B", "b", "Β", "β", "ב"].includes(value)));
assert.notEqual(bee.optionDetails["B"].sourceName, phoneticQuestions.find(question => question.prompt === "Banane").optionDetails["Β"].sourceName);
assert.equal(phoneticQuestions.find(question => question.prompt === "Koffer").optionDetails["ך"].name, "Kaf final");
const wrongLetter = submitRecallAnswer(startRecall([bee], true, 0), bee.options.find(value => value !== "B"), 1);
assert.equal(wrongLetter.feedback, "incorrect");
const revealedLetter = revealRecallAnswer(wrongLetter);
assert.equal(revealedLetter.feedback, "revealed");
const retriedLetter = retryRecall(revealedLetter);
assert.equal(retriedLetter.feedback, undefined);
assert.strictEqual(retriedLetter.questions[0].options, bee.options);
const correctedLetter = submitRecallAnswer(retriedLetter, "B", 2);
assert.equal(correctedLetter.correct, 0);
assert.equal(correctedLetter.retryCorrect, 1);
assert.equal(correctedLetter.phase, "repeat");
for (const variant of recallVariants.letters.slice(1)) {
  const snap = createTrainingSnapshot(letterSources.filter(source => source.subtype === variant),
    { ...config, direction: "reverse" }, false, variant);
  assert.equal(snap.mode, variant);
  assert.equal(snap.configuration.direction, "forward");
  assert.ok(createRecallQuestions(snap).every(question => question.kind === "mnemonic" && question.source.subtype === variant));
}
const { recallDefaults } = require(training + "trainingPreferences.ts");
for (const mode of recallVariants.letters) assert.equal(recallDefaults(mode).order, "original");
assert.equal(recallDefaults("specialCharacters").order, "random");
assert.deepEqual(createTrainingSnapshot(letterSources[0], config, false, "latinUppercase").sources[0].entries.map(row => row.value), ["A", "B"]);
const brackets = createRecallQuestions(createTrainingSnapshot(letterSources.at(-1), { ...config, direction: "reverse" }));
const igloo = brackets.find(question => question.prompt === "Iglu");
assert.deepEqual(igloo.answers.map(answer => answer.value), ["(", ")"]);
assert.ok(matchesRecallAnswer(igloo, ")"));
assert.ok(!matchesRecallAnswer(igloo, "）"));
assert.ok(matchesRecallAnswer(brackets.find(question => question.prompt === "Schlitten"), "\\"));
const generalMixed = createRecallQuestions(createTrainingSnapshot([ordinaryNumbers[1], ...letterSources], config), random);
assert.equal(new Set(generalMixed.map(question => question.id)).size, generalMixed.length);
assert.ok(generalMixed.some(question => question.kind === "mnemonic" && question.prompt === "("));
assert.ok(generalMixed.some(question => question.kind === "choice" && question.source.subtype === "zeroToHundred"));

const math = saved("science", "mathematicalSymbols", [entry("+", ["plus cue"], "plus")]);
const it = saved("science", "itSymbols", [entry("+", [], "plus")]);
const special = saved("letters", "specialCharacters", [entry("+", ["literal"]), entry("~", [" "])]);
const original = structuredClone([math, it, special]);
const sources = regularTrainingSources([math, it, special], "en", "allOn");
assert.deepEqual(sources[1].entries[0].mnemonics, ["plus cue"]);
assert.deepEqual(regularTrainingSources([math, it], "en", "allOff")[1].entries[0].mnemonics, []);
assert.deepEqual(sources[2].entries[0].mnemonics, ["literal"]);
assert.deepEqual([math, it, special], original);

const { currentQuestion, mnemonicHint } = require(training + "listTrainerEngine.ts");
const cross = createRecallQuestions(createTrainingSnapshot([letterSources.at(-1),
  { ...letterSources[0], entries: [entry("X", ["Iglu", "Iglu"])] }], { ...config, direction: "reverse", order: "random" })).find(q => q.prompt === "Iglu");
assert.equal(cross.sources.length, 2);
let crossGroup = startRecall([cross], true, 0);
for (const value of [")", "X"]) crossGroup = submitRecallAnswer(crossGroup, value, 1);
assert.deepEqual(currentQuestion(crossGroup).answers.map(a => a.value), ["("]);
assert.equal(crossGroup.progress, 2);
assert.equal(submitRecallAnswer(crossGroup, "(", 2).correct, 1);
const missedGroup = submitRecallAnswer(crossGroup, ")", 3);
assert.equal(missedGroup.missed.length, 1);
const repeating = submitRecallAnswer(retryRecall(missedGroup), "(", 4);
assert.equal(repeating.phase, "repeat");
assert.equal(repeating.retryCorrect, 1);
assert.equal(currentQuestion(repeating).answers.length, 3);

const major = majorTrainingSource({ 0: { symbol: "Kuh" }, 7: { symbol: "shoe" } }, ["0", "7", "8", "000"], "Major", "de", "en");
assert.equal(major.language, "de");
assert.equal(major.secondaryLanguage, "en");
assert.deepEqual(major.entries.map(item => item.value), ["0", "7", "8", "000"]);

const theList = saved("letters", "hebrew", [
  entry("00", ["shared", "  literal  "]), entry("א", ["shared"]),
  entry("אב", [""]), entry("Ε", ["Case", "case"]), entry("אף", ["apple"]),
  entry("אדם", ["stone"]), entry("אביב", ["rope"]), entry("אם", ["stone"]),
]);
const source = regularTrainingSources([theList], "de", "allOff")[0];
const choiceSource = { ...source, category: "science", subtype: "mathematicalSymbols" };
const snapshot = createTrainingSnapshot(choiceSource, config);
assert.ok(Object.isFrozen(snapshot.sources[0].entries[0].mnemonics));
assert.ok(Object.isFrozen(snapshot.configuration));
source.entries[0].mnemonics.push("later");
assert.deepEqual(snapshot.sources[0].entries[0].mnemonics, ["shared", "  literal  "]);

const questions = createRecallQuestions(snapshot, random);
assert.deepEqual(questions.map(q => q.prompt), ["00", "א", "Ε", "אף", "אדם", "אביב", "אם"]);
for (const q of questions) {
  const valid = theList.items.find(item => item.value === q.prompt).mnemonics;
  assert.equal(new Set(q.options).size, 4);
  assert.equal(q.answers.length, 1);
  assert.equal(q.options.filter(word => valid.includes(word)).length, 1);
  assert.ok(q.options.every(word => theList.items.some(item => item.mnemonics.includes(word))));
}
assert.ok(new Set(Array.from({ length: 20 }, () => {
  const question = createRecallQuestions(snapshot, random)[0];
  return question.options.indexOf(question.answers[0].value);
})).size > 1);

const sparse = { ...choiceSource, entries: [entry("1", ["a", "b"]), entry("2", ["c"]), entry("3", ["d"])] };
assert.deepEqual(recallAvailability(sparse), { forward: 2, reverse: 4 });
assert.deepEqual(createRecallQuestions(createTrainingSnapshot(sparse, config), random).map(q => q.prompt), ["2", "3"]);
const similar = { ...choiceSource, entries: [entry("7", ["Cafe\u0301", "moon"]), entry("8", ["Café"]),
  entry("9", ["fish"]), entry("0", ["stone"]), entry("1", ["boat"])] };
for (let i = 0; i < 20; i++) {
  const q = createRecallQuestions(createTrainingSnapshot(similar, config), random)[0];
  assert.ok(!q.options.includes("Café"));
  assert.equal(new Set(q.options.map(word => word.normalize("NFC"))).size, 4);
}

const {canCompleteMnemonicEdit, completeMnemonic} = require(training + "mnemonicCompletion.ts");
const letterValues = {latinUppercase:"A", latinLowercase:"a", greekUppercase:"Γ", greekLowercase:"γ", hebrew:"ג", specialCharacters:"\\"};
for (const [subtype, value] of Object.entries(letterValues)) {
  const list = regularTrainingSources([saved("letters", subtype, [entry(value, ["Rätsel", "großer Baum", "Ei"])])], "de", "allOff")[0];
  assert.deepEqual(recallAvailability(list), { forward: 1, reverse: 3 });
  const letters = createTrainingSnapshot(list, config);
  list.entries[0].mnemonics.push("later");
  const [q] = createRecallQuestions(letters);
  assert.equal(q.kind, "mnemonic");
  assert.equal(q.prompt, value);
  assert.equal(q.options, undefined);
  assert.deepEqual(q.answers.map(answer => answer.value), ["Rätsel", "großer Baum", "Ei"]);
  assert.ok(matchesRecallAnswer(q, "RÄTSEL"));
  assert.ok(matchesRecallAnswer(q, "Ra\u0308tsel"));
  assert.ok(!matchesRecallAnswer(q, "Ratsel"));
  assert.ok(!matchesRecallAnswer(q, "GROSSER BAUM"));
  assert.ok(matchesRecallAnswer(q, "GROẞER BAUM"));
  assert.equal(completeMnemonic(q, "R", "Rä", true), "Rä");
  assert.equal(completeMnemonic(q, "Rä", "räT", true), "räT");
  assert.equal(completeMnemonic(q, "rä", "räT", true), "Rätsel");
  assert.equal(completeMnemonic(q, "gr", "gro", true), "großer Baum");
  assert.equal(completeMnemonic(q, "Rätsel", "Rätse", true), "Rätse");
  assert.equal(completeMnemonic(q, "Rä", "Rät", false), "Rät");
  assert.equal(completeMnemonic(q, "E", "Ei", true), "Ei");
  assert.equal(completeMnemonic(q, "Fi", "Fis", true), "Fis");
  assert.equal(mnemonicHint(q, "gr").letter, subtype === "specialCharacters" ? "g" : "r");
  assert.equal(mnemonicHint(q, "").letter, subtype === "specialCharacters" ? "R" : "ä");
  assert.equal(mnemonicHint({ ...q, answers: [{ value: "Ä" }] }, "").letter, subtype === "specialCharacters" ? "Ä" : undefined);
  const attempt = startRecall([q], false, 0);
  assert.equal(attempt.correct, 0);
  const partial = submitRecallAnswer(attempt, completeMnemonic(q, "rä", "räT", true), 1);
  assert.equal(completeMnemonic(currentQuestion(partial), "rä", "rät", true), "rät");
  const helped = submitRecallAnswer(submitRecallAnswer({ ...partial, aided: true, hints: 1 }, "Ei", 2), "großer Baum", 3);
  assert.equal(helped.assisted, 1);
  assert.equal(helped.correct, 0);
  assert.equal(partial.progress, 1);
  assert.equal(partial.phase, "first");
  const duplicateAnswer = submitRecallAnswer(partial, "Rätsel", 2);
  assert.equal(duplicateAnswer.feedback, "incorrect");
  const completed = submitRecallAnswer(submitRecallAnswer(partial, "Ei", 2), "großer Baum", 3);
  assert.equal(completed.phase, "summary");
  assert.equal(completed.correct, 1);
  const wrong = submitRecallAnswer(attempt, "Ratsel", 1);
  assert.equal(wrong.feedback, "incorrect");
  const retry = submitRecallAnswer(retryRecall(wrong), "Rätsel", 2);
  const retryAfterReveal = submitRecallAnswer(retryRecall(revealRecallAnswer(wrong)), "Rätsel", 2);
  assert.deepEqual(retryAfterReveal, retry);
  assert.equal(retry.correct, 0);
  const helpedRetry = submitRecallAnswer(submitRecallAnswer({ ...retry, aided: true, hints: 1 }, "Ei", 3), "großer Baum", 4);
  assert.equal(helpedRetry.retryCorrect, 0);
  assert.equal(helpedRetry.assisted, 1);
  assert.equal(retry.retryCorrect, 0);
  assert.equal(submitRecallAnswer(submitRecallAnswer(retry, "Ei", 3), "großer Baum", 4).retryCorrect, 1);
}
const ambiguous = { kind:"mnemonic", prompt:"K", answers:[{value:"Kater"},{value:"Katze"}] };
assert.equal(completeMnemonic(ambiguous, "ka", "kat", true), "kat");
assert.equal(completeMnemonic(ambiguous, "kat", "katz", true), "Katze");
assert.equal(completeMnemonic({ ...ambiguous, answers:[{value:"Λόγος"}] }, "λο", "λοΓ", true), "λοΓ");
assert.equal(completeMnemonic({ ...ambiguous, answers:[{value:"Λόγος"}] }, "λό", "λόΓ", true), "Λόγος");
assert.ok(matchesRecallAnswer({ ...ambiguous, answers:[{value:"Λόγος"}] }, "ΛΌΓΟΣ"));
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, inputType:"insertText" }), true);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, inputType:"insertFromComposition" }), true);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, inputType:"insertText", composing:true }), false);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, inputType:"insertCompositionText" }), false);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:false, inputType:"insertText" }), false);
assert.equal(canCompleteMnemonicEdit("rät", "rä", { atEnd:true, inputType:"deleteContentBackward" }), false);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, key:"t" }), true);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, key:"Process" }), false);
assert.equal(canCompleteMnemonicEdit("rä", "rät", { atEnd:true, key:"t", composing:true }), false);

const reverse = createRecallQuestions(createTrainingSnapshot(source, { ...config, direction: "reverse" }));
assert.deepEqual(reverse[0].answers.map(a => a.value), ["00", "א"]);
assert.ok(matchesRecallAnswer(reverse[0], "א"));
assert.ok(matchesRecallAnswer(reverse.find(q => q.prompt === "Case"), "Ε"));
assert.ok(!matchesRecallAnswer(reverse.find(q => q.prompt === "Case"), "ε"));
assert.ok(!matchesRecallAnswer(reverse.find(q => q.prompt === "Case"), "Ε "));
const testAnswer = (subtype, category, value) => createRecallQuestions(createTrainingSnapshot(
  { ...source, kind: "regular", subtype, category, entries: [entry(value, ["cue"])] },
  { ...config, direction: "reverse" },
))[0];
const numeric = testAnswer("zeroToHundred", "numbers", "007");
assert.equal(numeric.kind, "numeric");
assert.ok(matchesRecallAnswer(numeric, "007"));
for (const bad of ["7", " 007", "007 ", "007\n", "0.07"]) assert.ok(!matchesRecallAnswer(numeric, bad));
const majorQuestion = createRecallQuestions(createTrainingSnapshot(major, { ...config, direction: "reverse" }))[0];
assert.equal(majorQuestion.kind, "numeric");
assert.ok(matchesRecallAnswer(majorQuestion, "0"));
assert.ok(!matchesRecallAnswer(majorQuestion, "000"));
const code = testAnswer("codingSyntax", "science", "if (a) {\n  run();\n}");
assert.equal(code.kind, "code");
assert.ok(matchesRecallAnswer(code, "if (a) {\r\n  run();\r\n}"));
assert.ok(!matchesRecallAnswer(code, "if (a) {\nrun();\n}"));
assert.ok(!matchesRecallAnswer(code, "if (a) {\n  run();\n}\n"));
for (const value of ["\\", '"', "'", "Γ", "ג", "A", " a "]) {
  const literal = testAnswer("specialCharacters", "letters", value);
  assert.ok(matchesRecallAnswer(literal, value));
  assert.ok(!matchesRecallAnswer(literal, value + " "));
}

const many = { ...choiceSource, entries: Array.from({ length: 60 }, (_, i) => entry(String(i), ["word " + i])) };
for (const scope of [10, 20, 50, "all"]) {
  const mixed = createRecallQuestions(createTrainingSnapshot(many, { ...config, scope, order: "random" }), random);
  assert.equal(new Set(mixed.map(q => q.prompt)).size, scope === "all" ? 60 : scope);
  assert.notDeepEqual(mixed.map(q => q.prompt), many.entries.slice(0, mixed.length).map(item => item.value));
}
const [first, second] = questions;
function finishChoiceGroup(session, time) {
  while (session.partial) {
    assert.equal(session.partial.options.filter(option => ["shared", "  literal  "].includes(option)).length, 1);
    session = submitRecallAnswer(session, session.partial.answers[0].value, time);
  }
  return session;
}
assert.equal(first.following.length, 1);
let recall = startRecall([first, second], true, 0);
assert.strictEqual(nextRecall(recall, 1), recall);
assert.strictEqual(submitRecallAnswer(recall, "unlisted", 1), recall);
const wrong = first.options.find(word => word !== first.answers[0].value);
recall = submitRecallAnswer(recall, wrong, 2);
assert.equal(recall.feedback, "incorrect");
assert.strictEqual(nextRecall(recall, 3), recall);
assert.equal(submitRecallAnswer(recall, first.answers[0].value, 3).progress, 1);
assert.deepEqual(recall.missed, [first]);

const retry = retryRecall(recall);
assert.equal(retry.feedback, undefined);
const immediateChoice = submitRecallAnswer(recall, wrong, 4);
assert.equal(immediateChoice.retryAttempts, 1);
assert.strictEqual(currentQuestion(immediateChoice).options, first.options);
assert.equal(retry.index, 0);
assert.strictEqual(retry.questions[0].options, first.options);
const wrongRetry = submitRecallAnswer(retry, wrong, 3);
assert.equal(wrongRetry.retryAttempts, 1);
assert.deepEqual(wrongRetry.missed, [first]);
recall = submitRecallAnswer(retryRecall(wrongRetry), first.answers[0].value, 4);
assert.equal(recall.index, 0);
recall = finishChoiceGroup(recall, 4);
assert.equal(recall.index, 1);
assert.equal(recall.correct, 0);
assert.equal(recall.retryAttempts, 2);
assert.equal(recall.retryCorrect, 1);

recall = submitRecallAnswer(recall, second.answers[0].value, 8);
assert.equal(recall.phase, "repeat");
assert.equal(recall.index, 0);
assert.equal(finishRepetition(recall, 9).phase, "summary");
recall = submitRecallAnswer(recall, first.answers[0].value, 10);
recall = finishChoiceGroup(recall, 10);
assert.equal(recall.phase, "summary");
assert.equal(recall.correct, 1);
assert.equal(recall.repeatCorrect, 1);
assert.equal(recall.repeated, 1);
assert.equal(recall.finishedAt, 10);

let direct = startRecall([numeric], false, 0);
direct = submitRecallAnswer(direct, "7", 1);
assert.equal(direct.feedback, "incorrect");
const immediate = submitRecallAnswer(direct, "007", 2);
assert.equal(immediate.retryCorrect, 1);
assert.equal(immediate.correct, 0);
assert.equal(immediate.missed.length, 1);
direct = revealRecallAnswer(direct);
assert.equal(direct.feedback, "revealed");
assert.equal(retryRecall(direct).attempt, 1);
assert.equal(nextRecall(direct, 2).phase, "summary");
assert.equal(nextRecall(direct, 2).correct, 0);
assert.equal(submitRecallAnswer(startRecall([numeric], false, 0), "007", 3).phase, "summary");

const deNumber = { ...saved("numbers", "zeroToHundred", [entry("0", ["x"])]), name: "Zahlen · 0–100" };
const duplicate = { ...deNumber, name: "Obsolete copy" };
const custom = { ...deNumber, id: "custom", name: "Andreas" };
const sameName = { ...custom, id: "different" };
const named = regularTrainingSources([deNumber, duplicate, custom, sameName], "en", "allOff");
assert.deepEqual(named.map(row => row.name), ["Numbers · 0–100", "Andreas", "Andreas"]);
assert.deepEqual(named.map(row => row.id), [deNumber.id, "custom", "different"]);

for (const system of classicSystems) assert.ok(classicAlphabet(system, ["0", "72"]).length > 0);
assert.deepEqual(classicAlphabet("major", ["0", "7", "982"]), ["000", "007", "982"]);
assert.equal(classicAlphabet("pairs").length, 100);
const grouped = generateSequence("classic", 3, "pairs", [], () => 0);
assert.equal(grouped.display, "00 00 00");
assert.ok(matchesSequence(grouped, "000000"));
assert.ok(matchesSequence(grouped, "00 00 00"));
assert.ok(!matchesSequence(grouped, "00-00-00"));
const hebrew = generateSequence("classic", 4, "hebrew", [], random);
assert.ok(hebrew.hebrew);
assert.ok(!matchesSequence(hebrew, hebrew.value + " "));
const account = generateSequence("accountNumber", 16, "digits", [], () => 0);
assert.equal(account.display, "0000-0000-0000-0000");
assert.ok(matchesSequence(account, "0000 0000-0000 0000"));
assert.ok(!matchesSequence(account, "0000\t0000-0000 0000"));
assert.ok(!matchesSequence(account, "0000-0000-0000-000"));
assert.ok(!matchesSequence(account, "0000-0000-0000-000O"));
assert.equal(firstDifference(account, "0000-0001-0000-0000"), 8);

for (let length = 8; length <= 32; length++) {
  for (let i = 0; i < 10; i++) {
    const password = generateSequence("password", length, "digits", [], random);
    assert.equal(password.value.length, length);
    assert.ok(passwordGroups.every(group => [...password.value].some(char => group.includes(char))));
    assert.ok(matchesSequence(password, password.value));
    assert.ok(!matchesSequence(password, password.value + " "));
    assert.ok(!matchesSequence(password, password.value.toLowerCase()));
  }
}
assert.equal(passwordGroups[3].length, 32);
const exact = { ...grouped, value: 'O01IlA"\\[]{}' + String.fromCharCode(96), comparison: "exact" };
assert.ok(matchesSequence(exact, exact.value));
assert.ok(!matchesSequence(exact, exact.value.replace("\\", "")));
assert.equal(new Set(Array.from({ length: 30 }, () => generateSequence("password", 8, "digits", [], random).value[0])).size > 4, true);

for (const [variant, profile] of Object.entries(difficultyProfiles)) {
  assert.equal(profile.version, 2);
  assert.deepEqual(difficultyAt(variant, 1), { length: profile.firstLength, durationMs: defaultTimings[variant].initialSeconds * 1000 });
  assert.equal(difficultyAt(variant, profile.levels).length, profile.maxLength);
  assert.throws(() => difficultyAt(variant, profile.levels + 1), RangeError);
}
assert.deepEqual(Object.values(defaultTimings).map(time => time.initialSeconds), [30, 60, 45]);
assert.equal(difficultyAt("classic", 4).durationMs, 29000);
assert.equal(difficultyAt("accountNumber", 18).durationMs, 26000);
assert.equal(difficultyAt("password", 31).durationMs, 35000);
const customTiming = { initialSeconds: 14, minSeconds: 12, maxSeconds: 17, changeSeconds: 2, interval: 3, direction: "increase" };
assert.equal(difficultyAt("classic", 3, customTiming).durationMs, 14000);
assert.equal(difficultyAt("classic", 4, customTiming).durationMs, 16000);
assert.equal(difficultyAt("classic", 7, customTiming).durationMs, 17000);
assert.equal(difficultyAt("classic", 28, { ...customTiming, direction: "decrease" }).durationMs, 12000);
assert.equal(difficultyAt("classic", 28, { ...customTiming, direction: "constant" }).durationMs, 14000);
for (const invalid of [
  { initialSeconds: NaN }, { minSeconds: -1 }, { maxSeconds: Infinity }, { interval: 0 },
  { changeSeconds: 0 }, { initialSeconds: 18 }, { minSeconds: 16 }, { maxSeconds: 90000 }, { direction: "none" },
]) {
  assert.ok(!isSurvivalTiming({ ...customTiming, ...invalid }));
  assert.throws(() => difficultyAt("classic", 1, { ...customTiming, ...invalid }), RangeError);
}
const changed = { ...customTiming };
const immutable = createRun("classic", 0, changed);
changed.initialSeconds = 17;
assert.ok(Object.isFrozen(immutable.timing));
assert.equal(startRound(immutable, grouped, 50).round.deadline, 14050);
assert.throws(() => generateSequence("password", 33, "digits", []), RangeError);
let run = startRound(createRun("classic", 0), grouped, 2);
assert.strictEqual(startRound(run, grouped, 4), run);
assert.strictEqual(submitRecall(run, grouped.value, 5), run);
assert.strictEqual(advanceDeadline(run, 30001), run);
assert.equal(advanceDeadline(run, 50000).phase, "recall");
const { sequenceHint, editAccount, formatAccount } = require(training + "sequenceGenerator.ts");
const { countSurvivalHint } = require(training + "survivalEngine.ts");
assert.deepEqual(classicAlphabet("major", ["0", "00", "000", "0000", "12"]), ["000", "012"]);
assert.equal(formatAccount("0000111122223333"), "0000-1111-2222-3333");
assert.equal(editAccount("", "0000-1111 2222-3333", 19, false).raw, "0000111122223333");
assert.equal(editAccount("012345", "012345", 4, true).raw, "01245");
assert.equal(editAccount("012345", "012345", 4, false).raw, "01235");
assert.deepEqual(editAccount("012345", "01923-45", 3, false), { raw: "0192345", caret: 3 });
assert.equal(editAccount("", "0".repeat(17), 17, false).raw.length, 17);
assert.deepEqual(sequenceHint(account, "0".repeat(17)), { key: "training.excess", count: 1 });
assert.deepEqual(sequenceHint(account, account.display), { key: "training.exact", count: 0 });
const secret = { value: "Ab!🚀", comparison: "exact" };
assert.deepEqual(sequenceHint(secret, "ab"), { key: "training.missing", count: 2 });
assert.deepEqual(sequenceHint(secret, "ab?🚀"), { key: "training.incorrectCount", count: 2 });
const assistedRun = countSurvivalHint(countSurvivalHint(enterRecall(run, 6)));
assert.equal(assistedRun.phase, "recall");
assert.equal(assistedRun.roundHints, 2);
const subsequent = startRound(submitRecall(assistedRun, grouped.value, 9), generateSequence("classic", 4, "pairs", []), 10);
assert.equal(subsequent.roundHints, 0);
assert.equal(subsequent.hints, 2);
const interrupted = interruptMemorization(run, 80);
assert.equal(interrupted.phase, "interrupted");
assert.ok(!("round" in interrupted));
assert.strictEqual(advanceDeadline(interrupted, 90000), interrupted);
const { confirmIncorrect, editRecall, survivalTotals } = require(training + "survivalEngine.ts");
const pendingFailure = submitRecall(advanceDeadline(run, 50000), "no", 50001);
assert.equal(pendingFailure.phase, "recall");
assert.equal(pendingFailure.rounds.length, 0);
const failed = confirmIncorrect(pendingFailure, 50002);
assert.equal(failed.phase, "gameOver");
assert.equal(failed.completedLevels, 0);
assert.strictEqual(submitRecall(failed, grouped.value, 50002), failed);
for (let level = 1; level <= 28; level++) {
  const at = advanceDeadline(run, run.round.deadline);
  run = submitRecall(at, run.round.sequence.value, 60000 * level);
  assert.equal(run.completedLevels, level);
  assert.equal(run.recalledCharacters, level * (level + 5));
  if (level < 28) run = startRound(run, generateSequence("classic", level + 3, "pairs", [], random), 60000 * level);
}
assert.equal(run.phase, "completed");
assert.strictEqual(startRound(run, grouped, 1e9), run);
for (const [variant, direction] of [["accountNumber", "constant"], ["password", "increase"]]) {
  let game = createRun(variant, 1, { ...customTiming, direction });
  for (let level = 1; level <= difficultyProfiles[variant].levels; level++) {
    const { length } = difficultyAt(variant, level, game.timing);
    const sequence = generateSequence(variant, length, "digits", [], random);
    game = startRound(game, sequence, level * 90000);
    game = submitRecall(advanceDeadline(game, game.round.deadline), sequence.value, game.round.deadline + 1);
  }
  assert.equal(game.phase, "completed");
  assert.equal(game.completedLevels, difficultyProfiles[variant].levels);
}

for (const variant of ["classic", "accountNumber", "password"]) {
  const opening = createRun(variant, 0);
  const sequence = generateSequence(variant, difficultyAt(variant, 1).length, "digits", [], random);
  const memorizing = startRound(opening, sequence, 21);
  const early = enterRecall(memorizing, 23);
  assert.equal(early.phase, "recall");
  assert.equal(early.completedLevels, 0);
  assert.equal(early.round.deadline, memorizing.round.deadline);
  assert.strictEqual(advanceDeadline(early, early.round.deadline), early);
  assert.strictEqual(enterRecall(early), early);
  const automatic = advanceDeadline(memorizing, memorizing.round.deadline);
  assert.strictEqual(enterRecall(automatic), automatic);
  assert.deepEqual({ ...early, recallAt: automatic.recallAt }, automatic);
  assert.equal(automatic.recallAt, memorizing.round.deadline);
  const pending = submitRecall(early, "", 25);
  assert.equal(pending.pendingAnswer, "");
  assert.equal(pending.phase, "recall");
  assert.strictEqual(submitRecall(pending, sequence.value, 26), pending);
  const checked = countSurvivalHint(pending);
  assert.equal(checked.roundHints, 1);
  const cancelled = editRecall(checked);
  assert.equal(cancelled.pendingAnswer, undefined);
  assert.strictEqual(confirmIncorrect(cancelled, 29), cancelled);
  const success = submitRecall(cancelled, sequence.value, 31);
  assert.equal(success.hints, 1);
  assert.deepEqual(success.rounds, [{ level: 1, correct: true, memorizationMs: 2, recallMs: 8 }]);
  const next = startRound(success, generateSequence(variant, difficultyAt(variant, 2).length, "digits", [], random), 50);
  const end = confirmIncorrect(submitRecall(enterRecall(next, 60), "!", 61), 72);
  assert.equal(end.phase, "gameOver");
  assert.equal(end.completedLevels, 1);
  assert.equal(end.rounds[1].correct, false);
  assert.strictEqual(confirmIncorrect(end, 73), end);
  assert.deepEqual(survivalTotals(end.rounds), { memorizationMs: 12, recallMs: 20, averageMemorizationMs: 6, averageRecallMs: 10 });
  assert.equal(submitRecall(early, sequence.value, 25).completedLevels, 1);
}

const readSource = file => readFileSync("src/components/training/" + file + ".tsx", "utf8");
const survivalUi = readSource("SurvivalScreen");
const tutorialUi = readSource("PasswordTutorial");
for (const color of ["#92D6AE", "#82AAFF", "#C3A5EE", "#EDBD6C"]) {
  assert.ok(tutorialUi.includes(color));
  assert.ok(!survivalUi.includes(color));
}
const listUi = readSource("ListTrainer");
const layout = readSource("TrainingLayout");
const exit = readSource("useTrainingExit");
assert.match(listUi, /mode === "general" && <TrainingSourceSelect label=\{t\("training.chooseLists"\)\}/);
const pickerUi = readSource("TrainingSourceSelect");
assert.match(pickerUi, /accessibilityRole="checkbox"/);
assert.match(pickerUi, /accessibilityState=\{\{ checked, disabled/);
assert.match(pickerUi, /onRequestClose=\{close\}/);
assert.match(pickerUi, /<ScrollView/);
assert.match(pickerUi, /label=\{doneLabel\}/);
assert.match(listUi, /useFocusEffect/);
assert.match(listUi, /multiline=\{question\.kind === "code"\}/);
assert.match(listUi, /onSubmitEditing=\{Platform\.OS === "web" \|\| question\.kind === "code" \? undefined/);
assert.match(layout, /accessibilityLabel=\{t\("training.settings"\)\}/);
assert.match(exit, /usePreventRemove/);
assert.match(exit, /drawerGuard\.current = request/);
assert.match(survivalUi, /router.navigate\(survivalHome\)/);
assert.match(listUi, /router.navigate\(trainingHome\)/);
assert.deepEqual(trainingDrawerAncestors("/training/classic"), ["/training", "/training/survival"]);
assert.deepEqual(trainingDrawerAncestors("/training/list-trainer"), ["/training", "list-training"]);
assert.deepEqual(trainingDrawerAncestors("/settings"), []);
const recallUi = survivalUi.split('} else if (run.phase === "recall") {')[1].split('} else if (run.phase === "levelComplete")')[0];
assert.ok(!recallUi.includes("<Sequence"));
assert.match(survivalUi, /clearInterval\(timer\)/);
assert.match(survivalUi, /removeEventListener\("visibilitychange"/);
assert.match(survivalUi, /AppState\.addEventListener/);
assert.match(survivalUi, /onPress=\{\(\) => setTutorial\(true\)\}/);
assert.equal(translate("de", "training.accountNumber"), "Kontonummer-Survival");
assert.equal(translate("en", "training.answerCorrect"), "Correct");


const { trainingKey } = require(training + "trainingKeyboard.ts");
const key = (name, flags = {}) => ({ key: name, ...flags });
assert.equal(trainingKey(key("ArrowUp"), "choice", 0, false, false), 7);
assert.equal(trainingKey(key("ArrowLeft"), "choice", 1, false, false), 4);
assert.equal(trainingKey(key("ArrowDown"), "choice", 1, false, false), 6);
assert.equal(trainingKey(key("ArrowRight"), "choice", 3, false, false), 4);
assert.equal(trainingKey(key("Enter"), "choice", 2, false, false), 2);
for (const [index, letter] of [..."ABCD"].entries()) assert.equal(trainingKey(key(letter), "choice", 0, false, false), index);
assert.equal(trainingKey(key("a"), "choice", -1, false, false), undefined);
assert.equal(trainingKey(key("Tab", { shiftKey: true }), "choice", 2, false, false), undefined);
assert.equal(trainingKey(key("Enter", { repeat: true }), "choice", 2, false, false), "ignore");
assert.equal(trainingKey(key("Enter", { repeat: true }), "direct", -1, true, false), "ignore");
assert.equal(trainingKey(key("Enter"), "direct", -1, true, false), "submit");
assert.equal(trainingKey(key("Enter"), "code", -1, true, false), undefined);
assert.equal(trainingKey(key("Enter", { ctrlKey: true }), "code", -1, true, false), "submit");
assert.equal(trainingKey(key("Enter", { metaKey: true }), "code", -1, true, false), "submit");
assert.equal(trainingKey(key("Enter", { keyCode: 229 }), "direct", -1, true, false), undefined);
assert.equal(trainingKey(key("Enter", { isComposing: true }), "choice", 0, false, false), undefined);
assert.equal(trainingKey(key("Escape"), "direct", -1, true, false), "exit");
assert.equal(trainingKey(key("Escape"), "other", -1, false, true), "dismiss");

const keyboardHook = readFileSync("src/components/training/useTrainingKeyboard.ts", "utf8");
assert.match(keyboardHook, /focusTarget\.current\?\.focus/);
assert.match(keyboardHook, /window\.removeEventListener\("keydown", keydown, true\)/);
assert.match(survivalUi, /focusTarget: recallInput/);
assert.match(survivalUi, /onRequestClose=\{cancelSubmission\}/);
assert.match(survivalUi, /continueButton.current\?\.focus/);
assert.match(survivalUi, /modal: exit.open \|\| confirming/);
assert.match(survivalUi, /training.editAnswer[\s\S]*?onPress=\{showHint\}[\s\S]*?onPress=\{submitAnyway\}/);
assert.equal(trainingKey(key("Enter", { repeat: true }), "direct", -1, false, true), "ignore");
assert.equal(trainingKey(key("Enter"), "direct", -1, true, true), undefined);
assert.equal(trainingKey(key("Escape"), "direct", -1, true, true), "dismiss");
assert.match(listUi, /editable=\{feedback !== "revealed" && !flashing\}/);
assert.doesNotMatch(listUi.split('feedback === "incorrect" && <View')[1].split('feedback === "revealed"')[0], /training.tryRecallAgain/);
assert.match(listUi, /await preferences.save\(\{ \.\.\.configuration, direction: next \}\)/);
assert.match(listUi, /createTrainingSnapshot\(selected, \{ \.\.\.configuration, direction, scope \}, phonetic, mode\)/);
assert.match(listUi, /!fixedDirection && <RecallDirectionChoices/);
assert.match(listUi, /onPress=\{retryAnswer\}/);
assert.match(layout, /<Text style=\{\[typography.button, styles.glyph, \{ color: textColor \}\]\}>\{glyph\}<\/Text>/);
assert.doesNotMatch(layout, /\bdirection\s*:/);
assert.match(layout, /option: \{[^}]*flexDirection: "row"/);
assert.match(layout, /letterLabel: \{[^}]*flexDirection: "row"/);
assert.match(layout, /glyph: \{[^}]*textAlign: "left"[^}]*writingDirection: "ltr"/);
assert.match(layout, /letterDescription: \{[^}]*minWidth: 0[^}]*textAlign: "left"[^}]*writingDirection: "ltr"/);
assert.match(listUi, /<RecallSettings initial=\{configuration\}/);
assert.match(listUi, /<RecallDirectionChoices direction=\{direction\}/);
assert.match(listUi, /prefix=\{"ABCD"\[index\]\}/);
assert.match(listUi, /feedback === "revealed"[\s\S]*?question\.answers\.map/);
assert.match(listUi, /feedback === "incorrect"[\s\S]*?training.showAnswer[\s\S]*?training.tryRecallAgain/);
assert.match(listUi, /onSettings=\{!session/);
assert.match(survivalUi, /onSettings=\{!run/);
assert.match(layout, /styles.footer[\s\S]*?onPress=\{onBack\}/);
assert.match(layout, /ios: "xmark", android: "close", web: "close"/);
assert.match(layout, /borderColor: focused \? palette.accent/);
const drawer = readFileSync("src/components/navigation/MnemoDrawer.tsx", "utf8");
const trainingRow = drawer.split("function DrawerTreeRow")[1].split("type TreeNodeProps")[0];
assert.match(drawer, /<DrawerTreeRow title={title} depth={depth}/g);
for (const style of ["treeItem", "treeChevron", "treeBranchText", "treeItemSelected"]) assert.ok(trainingRow.includes("styles." + style));
assert.ok(!drawer.includes('training.backToMode'));
assert.equal(translate("de", "training.readyToRecall"), "Bereit zur Eingabe");
assert.equal(translate("en", "training.leave"), "Leave training");

const ts = require("typescript");
const drawerModule = { exports: {} };
const renderNode = (type, props) => ({ type, props });
const drawerJs = ts.transpileModule(drawer + "\nexport { DrawerTreeRow, NavigationItem, TrainingDrawerNode };", {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  fileName: "MnemoDrawer.tsx",
}).outputText;
const nav = require("../src/config/trainingNavigation.ts");
const drawerImports = {
  "../../utils/phoneLayout": require("../src/utils/phoneLayout.ts"),
  "react/jsx-runtime": { jsx: renderNode, jsxs: renderNode, Fragment: "fragment" },
  "react-native": { useWindowDimensions: () => ({width:360,height:800}), StyleSheet: { create: styles => styles, hairlineWidth: 1 }, View: "view", Text: "text", Pressable: "button" },
  "../../theme/useThemeStyles": { useThemedStyles: styles => styles },
  "../../styles/typography": { typography: { labelStrong: {}, bodyStrong: {} } },
  "../../i18n": { useI18n: () => ({ t: key => key }) },
  "../../config/trainingNavigation": nav,
};
new Function("require", "module", "exports", drawerJs)(name => drawerImports[name] ?? {}, drawerModule, drawerModule.exports);
const { DrawerTreeRow, NavigationItem, TrainingDrawerNode } = drawerModule.exports;
const toggled = [], selectedRoutes = [];
const props = { pathname: "/training/classic", open: [nav.trainingHome, nav.survivalHome],
  onToggle: route => toggled.push(route), onSelect: route => selectedRoutes.push(route) };
const survivalNode = nav.trainingDestinations.find(node => node.route === nav.survivalHome);
const group = TrainingDrawerNode({ ...props, node: survivalNode, depth: 0 });
const survivalButton = DrawerTreeRow(group.props.children[0].props);
assert.equal(survivalButton.type, "button");
assert.equal(survivalButton.props.accessibilityRole, "button");
assert.equal(survivalButton.props.accessibilityState.expanded, true);
assert.equal(survivalButton.props.children[0].type, "view");
assert.equal(survivalButton.props.children[0].props.onPress, undefined);
survivalButton.props.onPress();
assert.deepEqual(toggled, [nav.survivalHome]);
assert.deepEqual(selectedRoutes, []);
const survivalLeaves = group.props.children[1];
assert.deepEqual(survivalLeaves.map(leaf => leaf.props.node.route),
  ["/training/classic", "/training/account-number", "/training/password"]);
const classicButton = DrawerTreeRow(TrainingDrawerNode(survivalLeaves[0].props).props.children[0].props);
assert.equal(classicButton.props.accessibilityState.selected, true);
classicButton.props.onPress();
assert.deepEqual(selectedRoutes, ["/training/classic"]);
assert.equal(classicButton.props.style({ pressed: false })[1].paddingLeft, 22);
const root = TrainingDrawerNode({ ...props, node: nav.trainingDrawerRoot, depth: -1 });
assert.deepEqual(root.props.children[1].props.children.map(leaf => leaf.props.node.route),
  [undefined, "/training/survival"]);
const listGroup = nav.listTrainingGroup;
assert.deepEqual(listGroup.children.map(node => node.id),
  ["general", "major", "numbers", "letters", "specialCharacters", "science", "it"]);
for (const [family, mode] of [["numbers", "allNumbers"], ["letters", "hebrew"]]) {
  const node = listGroup.children.find(item => item.id === family);
  const row = DrawerTreeRow(TrainingDrawerNode({ ...props, node, depth: 1, pathname: nav.listTrainerRoute,
    mode, onSelect: (route, mode) => selectedRoutes.push([route, mode]) }).props.children[0].props);
  assert.equal(node.children, undefined);
  assert.equal(row.props.accessibilityState.expanded, undefined);
  assert.equal(row.props.accessibilityState.selected, true);
  row.props.onPress();
  assert.deepEqual(selectedRoutes.at(-1), [nav.listTrainerRoute, family]);
}
const rootButton = NavigationItem(root.props.children[0].props);
assert.equal(rootButton.props.accessibilityState.expanded, true);
const { children: [shaft, plates], style: iconStyle } = rootButton.props.children[0].props.children.props;
assert.equal(iconStyle.width, 19);
assert.ok(shaft.props.style[0].height > shaft.props.style[0].width);
assert.ok(plates.every(plate => plate.props.style[0].width > plate.props.style[0].height));
assert.ok(plates.every(plate => plate.props.style[1].backgroundColor === shaft.props.style[1].backgroundColor));
rootButton.props.onPress();
assert.deepEqual(toggled, [nav.survivalHome, nav.trainingHome]);

// Exercise the exit hook's deferred actions without a browser or native device.
const exitJs = ts.transpileModule(exit, {
  fileName: "useTrainingExit.tsx",
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
}).outputText;
const approvedNavigation = { current: null };
let pendingAction = null;
let removal;
const exitCleanups = [];
let discarded = 0;
let navigation = 0;
const drawerGuard = { current: null };
const element = (type, props) => ({ type, props });
const imports = {
  "react/jsx-runtime": { jsx: element, jsxs: element },
  "expo-router": {
    useFocusEffect: effect => { const cleanup = effect(); if (cleanup) exitCleanups.push(cleanup); },
    usePreventRemove: (_active, callback) => { removal = callback; },
  },
  react: {
    createContext: value => value,
    useContext: () => drawerGuard,
    useRef: () => approvedNavigation,
    useEffect: effect => effect(),
    useCallback: callback => callback,
    useState: () => [pendingAction, update => { pendingAction = typeof update === "function" ? update(pendingAction) : update; }],
  },
  "react-native": { Platform: { OS: "web" }, Modal: "modal", ScrollView: "scroll", View: "view", StyleSheet: { create: styles => styles } },
  "../../i18n": { useI18n: () => ({ t: key => key }) },
  "../../theme/useThemeStyles": { useThemePalette: () => ({}) },
  "./TrainingLayout": { TrainingButton: "button", TrainingText: "text", trainingStyles: {} },
};
const exitModule = { exports: {} };
new Function("require", "module", "exports", exitJs)(key => imports[key], exitModule, exitModule.exports);
const renderExit = active => {
  for (const cleanup of exitCleanups.splice(0)) cleanup();
  return exitModule.exports.useTrainingExit(active, () => discarded++);
};
renderExit(true);
drawerGuard.current();
let exitDialog = renderExit(true).dialog;
assert.equal(exitDialog.props.visible, true);
exitDialog.props.onRequestClose();
assert.equal(navigation, 0);
assert.equal(discarded, 0);
drawerGuard.current();
exitDialog = renderExit(true).dialog;
const confirm = exitDialog.props.children.props.children.props.children[1].props.children[1];
confirm.props.onPress();
assert.equal(navigation, 0);
assert.equal(discarded, 1);
removal({ repeat: () => navigation++ });
assert.equal(navigation, 0);
const browserConfirm = renderExit(true).dialog.props.children.props.children.props.children[1].props.children[1];
browserConfirm.props.onPress();
assert.equal(navigation, 0);
assert.equal(discarded, 2);
const inactiveExit = renderExit(false);
assert.equal(drawerGuard.current, null);
inactiveExit.request();
assert.equal(renderExit(false).dialog, null);


renderExit(true);
const destinations = [];
const openList = () => destinations.push({ path: "/", subtype: "hebrew" });
drawerGuard.current(openList);
renderExit(true).dismiss();
assert.deepEqual(destinations, []);
drawerGuard.current(openList);
drawerGuard.current(() => destinations.push("wrong"));
const leave = renderExit(true).dialog.props.children.props.children.props.children[1].props.children[1];
leave.props.onPress();
leave.props.onPress();
assert.equal(discarded, 3);
assert.deepEqual(destinations, []);
renderExit(false);
renderExit(false);
assert.deepEqual(destinations, [{ path: "/", subtype: "hebrew" }]);
assert.match(drawer, /trainingExitGuard.current\(navigate\)/);
assert.match(drawer, /requestList\(node.listType, subtype\)/);
assert.match(drawer, /pathname: listTrainerRoute, params: \{ mode \}/);

// Mount the web keyboard effects with a fake DOM to exercise focus and cleanup.
const keyboardJs = ts.transpileModule(keyboardHook, {
  fileName: "useTrainingKeyboard.ts",
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const keyboardModule = { exports: {} };
const cleanupKeyboard = [];
const savedGlobals = [globalThis.window, globalThis.HTMLElement, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
let onKey, frame, submitted, focusedOption, exitCount = 0;
class MockElement {
  constructor(index, input = false) { this.index = index; this.input = input; }
  focus() { focusedOption = this.index; }
  matches() { return this.input; }
}
try {
  globalThis.HTMLElement = MockElement;
  globalThis.window = {
    addEventListener(name, callback, capture) { assert.equal(name, "keydown"); assert.equal(capture, true); onKey = callback; },
    removeEventListener(name, callback, capture) { assert.equal(name, "keydown"); assert.equal(capture, true); assert.equal(callback, onKey); onKey = undefined; },
  };
  globalThis.requestAnimationFrame = callback => { frame = callback; return 101; };
  globalThis.cancelAnimationFrame = id => { assert.equal(id, 101); frame = undefined; };
  const modules = {
    "expo-router": { useIsFocused: () => true },
    react: { useRef: current => ({ current }), useEffect: effect => cleanupKeyboard.push(effect()) },
    "react-native": { Platform: { OS: "web" } },
    "../../services/training/trainingKeyboard": { trainingKey },
  };
  new Function("require", "module", "exports", keyboardJs)(name => modules[name], keyboardModule, keyboardModule.exports);
  const elements = [0, 1, 2, 3].map(index => new MockElement(index));
  const actions = {
    active: true, modal: false, mode: "choice", focusKey: "1",
    focusTarget: { current: elements[0] }, options: { current: elements },
    submit: index => { submitted = index; }, exit: () => { exitCount++; }, dismiss: () => {},
  };
  keyboardModule.exports.useTrainingKeyboard(actions);
  frame();
  assert.equal(focusedOption, 0);
  const dispatch = (name, target, flags = {}) => onKey({
    key: name, target, ...flags,
    preventDefault() {}, stopImmediatePropagation() {},
  });
  dispatch("ArrowRight", elements[0]);
  assert.equal(focusedOption, 1);
  dispatch("Enter", elements[1]);
  assert.equal(submitted, 1);
  dispatch("Enter", elements[2], { repeat: true });
  assert.equal(submitted, 1);
  dispatch("Escape", elements[1], { isComposing: true });
  assert.equal(exitCount, 0);
  dispatch("Escape", elements[1]);
  assert.equal(exitCount, 1);
  let phases = 0;
  const oldDocument = globalThis.document;
  try {
    globalThis.document = { body: new MockElement(99) };
    actions.mode = "other";
    actions.primaryAction = () => phases++;
    dispatch("Enter", document.body);
    dispatch("Enter", document.body, { repeat: true });
    dispatch("Enter", document.body, { isComposing: true });
    actions.modal = true;
    dispatch("Enter", document.body);
    assert.equal(phases, 1);
  } finally { globalThis.document = oldDocument; }
} finally {
  for (const cleanup of cleanupKeyboard) cleanup?.();
  [globalThis.window, globalThis.HTMLElement, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = savedGlobals;
}
assert.equal(onKey, undefined);
assert.equal(frame, undefined);

async function persistence() {
  globalThis.fetch = () => { throw new Error("Training must work offline"); };
  const { values } = await import(mockStorage);
  assert.equal(await hasSeenPasswordTutorial(), false);
  await markPasswordTutorialSeen();
  assert.equal(await hasSeenPasswordTutorial(), true);
  assert.equal(values.size, 1);
  const defaults = await initializeMajorDefaultsOnce("de", true, { preview: true });
  assert.ok(Object.keys(defaults).length > 0);
  assert.equal(values.size, 1);
  const settings = { language: "en", inheritanceMode: "custom", majorSystemEnabled: true,
    majorSystemLanguage: "de", majorSystemSecondaryLanguage: "en" };
  const { sources } = await loadTrainingSources(settings, "Major");
  assert.equal(sources[0].kind, "major");
  assert.equal(sources[0].language, "de");
  assert.equal(sources[0].entries.length, 1003);
  assert.equal(values.size, 1);
  const off = await loadTrainingSources({ ...settings, majorSystemEnabled: false }, "Major");
  assert.equal(off.sources.length, 0);
  const savedKey = "@methusalem_saved_lists";
  const inaccessible = { ...custom, id: "invalid", subtype: "unknown" };
  const empty = { ...custom, id: "empty", items: [entry("0", [])] };
  const unassignedLegacy = { name: "No saved identity", mode: "zeroToHundred", items: [{ number: "0", symbol: "cue" }] };
  values.set(savedKey, JSON.stringify([deNumber, duplicate, custom, sameName, inaccessible, empty, unassignedLegacy]));
  const rawLists = values.get(savedKey);
  const current = await loadTrainingSources({ ...settings, majorSystemEnabled: false }, "Major");
  assert.deepEqual(current.sources.map(list => [list.id, list.name]), [["zeroToHundred", "Numbers · 0–100"]]);
  assert.deepEqual(current.sources[0].entries.find(row => row.mnemonics.length).mnemonics, ["x"]);
  assert.equal(values.get(savedKey), rawLists);
  values.set(savedKey, JSON.stringify([{ ...custom, name: "New name", items: [entry("0", ["updated cue"])] }, deNumber]));
  const refreshed = await loadTrainingSources({ ...settings, majorSystemEnabled: false }, "Major");
  assert.deepEqual(refreshed.sources.map(list => list.name), ["Numbers · 0–100"]);
  assert.deepEqual(refreshed.sources[0].entries.find(row => row.mnemonics.length).mnemonics, ["updated cue"]);

  assert.equal(defaultRecall.order, "random");
  assert.equal(defaultRecall.repeatIncorrect, true);
  assert.equal(await loadRecallVariant("numbers"), "zeroToHundred");
  assert.equal(await loadRecallVariant("letters"), "letters");
  await saveRecallVariant("numbers", "allNumbers");
  await saveRecallVariant("letters", "hebrew");
  await assert.rejects(saveRecallVariant("letters", "specialCharacters"), RangeError);
  assert.equal(await loadRecallVariant("numbers"), "allNumbers");
  assert.equal(await loadRecallVariant("letters"), "hebrew");
  await saveTrainingPreferences("recall-hebrew", { ...defaultRecall, scope: 10 });
  assert.equal((await loadTrainingPreferences("recall-hebrew")).scope, 10);
  assert.equal(await loadTrainingPreferences("recall-letters"), undefined);
  assert.deepEqual(await loadRecallSelection(), []);
  await saveRecallSelection(["hebrew", "custom", "latinUppercase", "hebrew", "zeroToHundred"]);
  assert.deepEqual(await loadRecallSelection(), ["zeroToHundred", "latinUppercase", "hebrew"]);
  await saveTrainingPreferences("recall-zeroToHundred", { ...defaultRecall, direction: "reverse" });
  await saveTrainingPreferences("recall-thousands", { ...defaultRecall, scope: 10 });
  await saveTrainingPreferences("recall-allNumbers", { ...defaultRecall, order: "original" });
  assert.equal((await loadTrainingPreferences("recall-zeroToHundred")).direction, "reverse");
  assert.equal((await loadTrainingPreferences("recall-thousands")).scope, 10);
  assert.equal((await loadTrainingPreferences("recall-allNumbers")).order, "original");
  assert.equal(await loadTrainingPreferences("recall"), undefined);
  await saveTrainingPreferences("recall", { ...defaultRecall, order: "original", repeatIncorrect: false });
  await saveTrainingPreferences("classic", { timing: customTiming, system: "pairs" });
  await saveTrainingPreferences("accountNumber", { timing: { ...customTiming, direction: "constant" }, system: "digits" });
  assert.equal(await loadTrainingPreferences("password"), undefined);
  const priorRecall = await loadTrainingPreferences("recall");
  const heldSnapshot = createTrainingSnapshot(source, priorRecall);
  await saveTrainingPreferences("recall", { ...priorRecall, direction: "reverse" });
  const changedRecall = await loadTrainingPreferences("recall");
  assert.equal(changedRecall.direction, "reverse");
  assert.equal(heldSnapshot.configuration.direction, "forward");
  assert.equal(changedRecall.order, "original");
  assert.equal((await loadTrainingPreferences("recall")).repeatIncorrect, false);
  assert.equal((await loadTrainingPreferences("classic")).system, "pairs");
  assert.equal((await loadTrainingPreferences("accountNumber")).timing.direction, "constant");
  await assert.rejects(saveTrainingPreferences("classic", { timing: { ...customTiming, interval: -1 }, system: "digits" }), RangeError);
  assert.equal((await loadTrainingPreferences("classic")).timing.interval, 3);
  await saveTrainingPreferences("classic", defaultSurvival("classic"));
  assert.deepEqual(await loadTrainingPreferences("classic"), defaultSurvival("classic"));
  assert.notEqual(survivalConfigurationKey("default", customTiming), survivalConfigurationKey("default", { ...customTiming, interval: 4 }));

  const a = { mode: "password", configuration: "default", profileVersion: 1, durationMs: 2000,
    date: "2026-01-01", completedLevels: 5, finalLength: 12, recalledCharacters: 50, answer: "RAW_ANSWER", target: "RAW_TARGET" };
  const first = await recordTraining(a);
  assert.equal(first.completedLevels, 5);
  assert.equal(first.memorizationMs, undefined);
  const timed = await recordTraining({ ...a, hints: 0, completedLevels: 1, memorizationMs: 111, recallMs: 222,
    rounds: [{ answer: "RAW_PRIVATE" }], pendingAnswer: "RAW_PENDING" });
  assert.equal(timed.memorizationMs, 111);
  assert.equal(timed.recallMs, 222);
  assert.ok(!values.get("@mnemo_training_history_v1").includes("RAW_"));
  assert.equal((await recordTraining({ ...a, completedLevels: 1 })).completedLevels, 5);
  assert.equal((await recordTraining({ ...a, completedLevels: 2, profileVersion: 2 })).completedLevels, 2);
  assert.equal((await recordTraining({ ...a, completedLevels: 3, configuration: "other" })).completedLevels, 3);
  assert.equal((await recordTraining({ ...a, completedLevels: 4, mode: "accountNumber" })).completedLevels, 4);
  await Promise.all(Array.from({ length: 155 }, () => recordTraining({
    mode: "recall", date: a.date, durationMs: 100, sourceId: "x", questions: 10, correct: 7, repeats: 3, retryAttempts: 2, retryCorrect: 1,
  })));
  assert.equal((await loadSurvivalBest(a)).completedLevels, 5);
  assert.equal((await loadSurvivalBest({ ...a, profileVersion: 2 })).completedLevels, 2);
  assert.equal(await loadSurvivalBest({ ...a, profileVersion: 2, configuration: survivalConfigurationKey("default", customTiming) }), undefined);
  const raw = values.get("@mnemo_training_history_v1");
  assert.ok(!raw.includes("RAW_"));
  const history = JSON.parse(raw);
  assert.equal(history.version, 1);
  assert.equal(history.entries.length, 150);
  assert.equal(history.entries[0].retryAttempts, 2);
  assert.equal(history.entries[0].retryCorrect, 1);
  assert.equal(history.bests.length, 5);
  await recordTraining({ ...a, hints: 2, completedLevels: 9 });
  await recordTraining({ ...a, hints: 0, completedLevels: 4 });
  assert.equal((await loadSurvivalBest({ ...a, hints: 1 })).completedLevels, 9);
  assert.equal((await loadSurvivalBest({ ...a, hints: 0 })).completedLevels, 4);
  assert.equal((await loadSurvivalBest(a)).hints, undefined);
  const store = require("../src/services/majorListStorage.ts");
  const zeros = ["0000", "000", "00", "0"];
  const zeroEntries = Object.fromEntries(zeros.map(value => [value, { value, symbol: "word" + value, reviewed: true, source: "manual", assignmentRevision: 1 }]));
  await store.saveMajorList("de", zeroEntries);
  assert.deepEqual(await store.loadMajorList("de"), zeroEntries);
  await store.saveMajorList("en", { 361: { ...zeroEntries["00"], value: "361" } });
  const symbols = await store.loadAllMajorListSymbols();
  const { getMnemonicConflict } = require("../src/utils/mnemonicValidation.ts");
  for (const language of ["en", "de"]) {
    const message = getMnemonicConflict(entry("1", []), 0, " WORD00 ", [], [], null, language, symbols, "numbers");
    assert.match(message, /DE · 00/);
    assert.match(message, /EN · 361/);
  }
  const ordinary = require("../src/services/listStorage.ts");
  values.set(savedKey, JSON.stringify([saved("numbers", "zeroToHundred", [entry("0", ["old"]), entry("00", ["old pair"])])]));
  const lists = await ordinary.loadStoredLists();
  await ordinary.saveStoredLists(lists);
  const restored = (await ordinary.loadStoredLists())[0].items;
  assert.deepEqual(restored.map(row => row.value), zeros);
  assert.deepEqual(restored[2].mnemonics, ["old pair"]);
  const { loadMode1Template } = require("../src/services/mode1Templates.ts");
  const { createSymbolExportSnapshot } = require("../src/services/export/createExportSnapshot.ts");
  const { exportList } = require("../src/services/export/exportList.ts");
  const readings = "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n".split(" ");
  const scripts = {
    hiragana: "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん",
    katakana: "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン",
  };
  const japanese = [];
  for (const [subtype, characters] of Object.entries(scripts)) {
    const template = await loadMode1Template(subtype);
    assert.equal(new Set(template.map(row => row.value)).size, 46);
    assert.equal(template.map(row => row.value).join(""), characters);
    assert.deepEqual(template.map(row => row.transcription), readings);
    const items = template.map(({ value, transcription }) => ({ ...entry(value, []), transcription }));
    items[0].mnemonics = ["Albatross", "Apple"];
    items[1].mnemonics = [subtype + " image"];
    japanese.push(saved("letters", subtype, items));
    const exported = createSymbolExportSnapshot({ items, name: subtype, subtype, category: "letters",
      inheritanceMode: "custom", interfaceLanguage: "de" });
    for (const format of ["txt", "csv", "json"]) {
      const content = exportList(exported, format).content;
      for (const value of characters) assert.ok(content.includes(value));
    }
  }
  await ordinary.saveStoredLists(japanese);
  assert.deepEqual((await ordinary.loadStoredLists()).map(row => row.items[1].mnemonics), [["hiragana image"], ["katakana image"]]);
  const activeKana = (await loadTrainingSources(settings, "Major", false)).sources;
  assert.equal(activeKana.length, 2);
  const kanaQuestions = createRecallQuestions(createTrainingSnapshot([...activeKana].reverse(), config, false, "allKana"));
  assert.deepEqual(kanaQuestions.map(q => q.prompt), ["あ", "い", "ア", "イ"]);
  assert.equal(new Set(kanaQuestions.map(q => q.id)).size, 4);
  assert.equal(mnemonicHint(kanaQuestions[0], "Ap").letter, "p");
  const kanaPartial = submitRecallAnswer(startRecall(kanaQuestions, false, 0), "Apple", 1);
  assert.equal(completeMnemonic(currentQuestion(kanaPartial), "Al", "Alb", true), "Albatross");
  assert.equal(submitRecallAnswer(kanaPartial, "Albatross", 2).index, 1);
  for (const mode of ["allLatin", "allGreek"]) {
    const parts = letterSources.filter(s => recallModeSources(mode).includes(s.subtype));
    const questions = createRecallQuestions(createTrainingSnapshot(parts.reverse(), config, false, mode));
    assert.deepEqual(questions.map(q => q.prompt), mode === "allLatin" ? ["A", "B", "a", "b"] : ["Β", "β"]);
    assert.ok(questions.every(q => q.kind === "mnemonic"));
  }
  const numbers = [entry("23", ["Cloud", "Fog"]), entry("42", ["Cloud"])];
  const otherNumbers = [saved("numbers", "thousands", [entry("1000", ["Cloud"])])];
  const { validateMnemonics } = require("../src/utils/mnemonicValidation.ts");
  assert.equal(getMnemonicConflict(numbers[0], 0, "Cloud", numbers, otherNumbers, null, "en", new Set(), "numbers"), null);
  assert.equal(validateMnemonics(numbers, otherNumbers, null, "numbers"), null);
  assert.ok(validateMnemonics(numbers, [], null, "letters"));
  assert.ok(validateMnemonics([entry("23", ["Cloud", "Cloud"])], [], null, "numbers"));
  assert.ok(validateMnemonics(numbers, [saved("letters", "hebrew", [entry("א", ["Cloud"])])], null, "numbers"));
  await ordinary.saveStoredLists([saved("numbers", "zeroToHundred", numbers), ...otherNumbers]);
  const selectedNumbers = (await loadTrainingSources(settings, "Major", false)).sources;
  const cue = createRecallQuestions(createTrainingSnapshot(selectedNumbers, { ...config, direction: "reverse" })).find(q => q.prompt === "Cloud");
  assert.deepEqual(cue.answers.map(answer => answer.value), ["23", "42", "1000"]);
  const one = submitRecallAnswer(startRecall([cue], true, 0), "42", 1);
  const twice = submitRecallAnswer(one, "42", 2);
  assert.equal(twice.progress, 1);
  const two = submitRecallAnswer(twice, "1000", 3);
  assert.equal(two.phase, "first");
  const done = submitRecallAnswer(two, "23", 4);
  assert.equal(done.phase, "repeat");
  assert.equal(done.retryCorrect, 1);
  const positions = (await loadMode1Template("zeroToHundred")).map(item => item.value);
  assert.deepEqual(positions, [...zeros, ...Array.from({ length: 100 }, (_, i) => String(i + 1))]);
  const zeroCues = regularTrainingSources([saved("numbers", "zeroToHundred", zeros.map(v => entry(v, ["zero"])).reverse())], "en", "allOff");
  const zeroGroup = createRecallQuestions(createTrainingSnapshot(zeroCues, { ...config, direction: "reverse" }))[0];
  assert.deepEqual(zeroGroup.answers.map(a => a.value), zeros);
  assert.equal(zeros.reduce((s, value) => submitRecallAnswer(s, value, 1), startRecall([zeroGroup], false, 0)).correct, 1);
  console.log("Training source, recall, Survival, privacy, tutorial and persistence regressions passed.");
}
persistence().catch(error => { console.error(error); process.exitCode = 1; });
