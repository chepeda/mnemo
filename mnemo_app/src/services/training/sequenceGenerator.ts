import { regularMajorPosition } from "../../utils/numericPositions";
import alphabets from "../../data/trainingAlphabets.json";
import type { RandomSource, SurvivalVariant } from "../../types/training";
import { difficultyProfiles } from "./difficultyProfiles";
import { pick, shuffled } from "./random";

export const classicSystems = [
  "digits", "pairs", "major", "latinUppercase", "latinLowercase",
  "greekUppercase", "greekLowercase", "hebrew", "specialCharacters",
] as const;
export type ClassicSystem = typeof classicSystems[number];

const digits = alphabets.zeroToHundred.filter(value => /^[0-9]$/.test(value));
const pairs = alphabets.zeroToHundred.filter(value => /^(0|[1-9][0-9]?)$/.test(value))
  .map(value => value.padStart(2, "0"));

export const passwordGroups = [digits, alphabets.latinUppercase, alphabets.latinLowercase, alphabets.specialCharacters] as const;

export type SurvivalSequence = Readonly<{
  value: string;
  units: readonly string[];
  display: string;
  comparison: "exact" | "spaces" | "account";
  hebrew?: boolean;
}>;

export function classicAlphabet(system: ClassicSystem, majorValues: readonly string[]): readonly string[] {
  switch (system) {
    case "digits": return digits;
    case "pairs": return pairs;
    case "major": return majorValues.filter(regularMajorPosition).map(value => value.padStart(3, "0"));
    default: return alphabets[system];
  }
}

export function generateSequence(
  variant: SurvivalVariant, length: number, system: ClassicSystem,
  majorValues: readonly string[], random: RandomSource = Math.random,
): SurvivalSequence {
  const profile = difficultyProfiles[variant];
  if (!Number.isInteger(length) || length < profile.firstLength || length > profile.maxLength) {
    throw new RangeError("Invalid Survival sequence length");
  }
  if (variant === "accountNumber") {
    const value = Array.from({ length }, () => pick(digits, random)).join("");
    const units = value.match(/.{4}/g)!;
    return { value, units, display: units.join("-"), comparison: "account" };
  }
  if (variant === "password") {
    const units = shuffled([
      ...passwordGroups.map(group => pick(group, random)),
      ...Array.from({ length: length - passwordGroups.length }, () => pick(pick(passwordGroups, random), random)),
    ], random);
    const value = units.join("");
    return { value, units, display: value, comparison: "exact" };
  }
  const alphabet = classicAlphabet(system, majorValues);
  if (!alphabet.length) throw new RangeError("Empty Classic Survival alphabet");
  const units = Array.from({ length }, () => pick(alphabet, random));
  const grouped = system === "major" || system === "pairs" || system === "digits";
  return {
    value: units.join(""), units, display: units.join(grouped ? " " : ""),
    comparison: grouped ? "spaces" : "exact", hebrew: system === "hebrew",
  };
}

export function comparableAnswer(sequence: SurvivalSequence, answer: string): string {
  if (sequence.comparison === "account") return answer.replace(/[ -]/g, "");
  if (sequence.comparison === "spaces") return answer.replace(/ /g, "");
  return answer;
}

export function formatAccount(raw: string) {
  return raw.replace(/(\d{4})(?=\d)/g, "$1-");
}

export function editAccount(previous: string, text: string, caret: number, backward: boolean) {
  const clean = (value: string) => value.replace(/[ -]/g, "");
  let raw = clean(text);
  let offset = clean(text.slice(0, caret)).length;
  const display = formatAccount(previous);
  // A deleted presentation separator consumes its adjacent digit.
  if (raw === previous && display.length === text.length + 1 && display[caret] === "-") {
    if (backward) offset--;
    raw = raw.slice(0, offset) + raw.slice(offset + 1);
  }
  return { raw, caret: formatAccount(raw.slice(0, offset)).length };
}

export function sequenceHint(sequence: SurvivalSequence, answer: string) {
  const actual = [...comparableAnswer(sequence, answer)];
  const expected = [...sequence.value];
  const delta = actual.length - expected.length;
  const count = Math.abs(delta) || actual.filter((character, i) => character !== expected[i]).length;
  const key = delta < 0 ? "training.missing" : delta > 0 ? "training.excess"
    : count ? "training.incorrectCount" : "training.exact";
  return { key, count } as const;
}

export function matchesSequence(sequence: SurvivalSequence, answer: string): boolean {
  return comparableAnswer(sequence, answer) === sequence.value;
}

export function firstDifference(sequence: SurvivalSequence, answer: string): number | undefined {
  const expected = [...sequence.value];
  const actual = [...comparableAnswer(sequence, answer)];
  for (let i = 0; i < Math.max(expected.length, actual.length); i++) {
    if (expected[i] !== actual[i]) return i + 1;
  }
}
