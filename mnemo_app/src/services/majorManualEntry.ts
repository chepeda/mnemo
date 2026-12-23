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

/** Build a manual entry and report phonetic validity independently of storage.
 * A mismatch is a warning, not a reason to discard the user's own symbol. */
export function assessManualMajorEntry(
  symbol: string,
  value: number | string,
  primaryLanguage: MajorSystemLanguage,
  primary: MajorAssignmentProfile,
  secondaryLanguage: MajorSystemLanguage | null,
  secondary: MajorAssignmentProfile | null,
): { entry: MajorListEntry; soundMatches: boolean } | null {
  const raw = symbol.trim();
  if (typeof value === "string") {
    if (/^0{2,4}$/.test(value) && raw) {
      return { soundMatches: false, entry: { value, symbol: raw, kind: "single", source: "manual",
        wordLanguage: primaryLanguage, assignmentRevision: primary.revision, reviewed: true } };
    }
    if (!/^(0|[1-9]\d{0,2})$/.test(value)) return null;
    value = Number(value);
  }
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
    const savedParts: [MajorListPart, MajorListPart] = [
      { value: left, symbol: first, wordLanguage: firstChoice?.language ?? primaryLanguage },
      { value: right, symbol: second, wordLanguage: secondChoice?.language ?? primaryLanguage },
    ];
    return {
      soundMatches: Boolean(firstChoice && secondChoice),
      entry: {
        value: String(value), symbol: `${first} + ${second}`,
        kind: "two_word_reserve", parts: savedParts,
        wordLanguage: primaryLanguage, assignmentRevision: primary.revision,
        source: "manual", reviewed: true,
      },
    };
  }
  // Other input is preserved as plain text, without invalid reserve metadata.
  const selected = parts.length === 1 ? choose(raw, value, choices) : null;
  return {
    soundMatches: selected !== null,
    entry: {
      value: String(value), symbol: raw, kind: "single",
      wordLanguage: selected?.language ?? primaryLanguage,
      assignmentRevision: selected?.profile.revision ?? primary.revision,
      source: "manual", reviewed: true,
    },
  };
}

/** Only empty input or an invalid numeric position prevents construction. */
export function buildManualMajorEntry(
  ...args: Parameters<typeof assessManualMajorEntry>
): MajorListEntry | null {
  return assessManualMajorEntry(...args)?.entry ?? null;
}
