/** Manual replacements for V10 entries, including editable 2+1 picture pairs.
 * An unknown pronunciation is only an estimate; manual edits are the user's
 * own choice, not a certification of its linguistic correctness. */
import type { MajorAssignmentProfile } from "./majorAssignmentStorage";
import type { MajorListEntry, MajorListPart } from "./majorListStorage";
import type { MajorSystemLanguage } from "../types/settings";
import { validateMajorCandidate } from "../utils/majorPhonetics";

type AssignmentChoice = { language: MajorSystemLanguage; profile: MajorAssignmentProfile };

function choose(word: string, value: number, choices: AssignmentChoice[]) {
  for (const choice of choices) {
    const checked = validateMajorCandidate(word, value, choice.language, choice.profile.digits);
    if (checked.status !== "invalid" && checked.match !== "none") return choice;
  }
  return null;
}

/** Returns null when a replacement cannot be validated in either active language. */
export function buildManualMajorEntry(
  symbol: string,
  value: number,
  primaryLanguage: MajorSystemLanguage,
  primary: MajorAssignmentProfile,
  secondaryLanguage: MajorSystemLanguage | null,
  secondary: MajorAssignmentProfile | null,
): MajorListEntry | null {
  const raw = symbol.trim();
  if (!raw || !Number.isInteger(value) || value < 0 || value > 999) return null;
  const choices: AssignmentChoice[] = [{ language: primaryLanguage, profile: primary }];
  if (secondaryLanguage && secondaryLanguage !== primaryLanguage && secondary) {
    choices.push({ language: secondaryLanguage, profile: secondary });
  }
  const parts = raw.split(/\s*\+\s*/);
  if (parts.length === 2 && value >= 100 && parts.every(Boolean)) {
    const [first, second] = parts;
    const left = Math.floor(value / 10);
    const right = value % 10;
    const firstChoice = choose(first, left, choices);
    const secondChoice = choose(second, right, choices);
    if (!firstChoice || !secondChoice) return null;
    const savedParts: [MajorListPart, MajorListPart] = [
      { value: left, symbol: first, wordLanguage: firstChoice.language },
      { value: right, symbol: second, wordLanguage: secondChoice.language },
    ];
    return {
      value: String(value), symbol: `${first} + ${second}`,
      kind: "two_word_reserve", parts: savedParts,
      wordLanguage: primaryLanguage, assignmentRevision: primary.revision,
      source: "manual", reviewed: true,
    };
  }
  if (parts.length !== 1) return null;
  const selected = choose(raw, value, choices);
  if (!selected) return null;
  return {
    value: String(value), symbol: raw, kind: "single",
    wordLanguage: selected.language, assignmentRevision: selected.profile.revision,
    source: "manual", reviewed: true,
  };
}
