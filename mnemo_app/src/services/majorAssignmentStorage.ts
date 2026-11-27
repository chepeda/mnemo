import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MajorSystemLanguage } from "../types/settings";

/** M4 – MJ-Zuweisungen sind unabhängig von normalen Zahlenlisten und Vererbung. */
export type MajorAssignmentDigits = string[][];
export type MajorAssignmentProfile = {
  schemaVersion: 1;
  revision: number;
  digits: MajorAssignmentDigits;
};

const STORAGE_PREFIX = "@mnemo_major_assignment_v1_";

// Einträge bezeichnen Lautgruppen. Ihre Aussprache wird erst in M5 ausgewertet.
// Bei mehrdeutigen Schreibweisen (z. B. CH, G, C) ist später der Wortkontext nötig.
const DEFAULTS: Record<MajorSystemLanguage, readonly (readonly string[])[]> = {
  de: [
    ["S", "Z", "ẞ"], ["T", "D"], ["N"], ["M"], ["R"],
    ["L"], ["SCH", "CH", "J"], ["K", "G", "CK"], ["F", "V", "W"], ["P", "B"],
  ],
  en: [
    ["S", "Z"], ["T", "D"], ["N"], ["M"], ["R"],
    ["L"], ["SH", "CH", "J"], ["K", "G", "CK", "Q"], ["F", "V"], ["P", "B"],
  ],
};

const cloneDigits = (digits: readonly (readonly string[])[]): MajorAssignmentDigits =>
  digits.map((row) => [...row]);

export function defaultMajorAssignments(language: MajorSystemLanguage): MajorAssignmentDigits {
  return cloneDigits(DEFAULTS[language]);
}

export function formatMajorAssignmentDraft(digits: readonly (readonly string[])[]): string[] {
  return digits.map((row) => row.join(", "));
}

export type MajorAssignmentValidation =
  | { ok: true; digits: MajorAssignmentDigits }
  | { ok: false; reason: "missing" | "invalid" | "duplicate"; digit: number; token?: string; otherDigit?: number };

function canonicalToken(token: string): string {
  // JavaScript uppercased 'ß' normally to 'SS'; preserve it as its own token.
  return token.trim().normalize("NFC").replace(/ß/g, "ẞ").toUpperCase();
}

/** M4: Grundprüfung der manuellen Lautgruppen, keine phonetische Wortvalidierung (M5). */
export function validateMajorAssignments(drafts: readonly string[]): MajorAssignmentValidation {
  if (drafts.length !== 10) return { ok: false, reason: "missing", digit: 0 };

  const seen = new Map<string, number>();
  const digits: MajorAssignmentDigits = [];
  for (let digit = 0; digit < 10; digit++) {
    const tokens = drafts[digit].split(",").map(canonicalToken);
    if (tokens.some((token) => token.length === 0)) return { ok: false, reason: "missing", digit };
    for (const token of tokens) {
      // Nur Konsonanten-Schreibweisen, inkl. Mehrbuchstabengruppen wie SCH/SH/CK.
      if (!/^[BCDFGHJKLMNPQRSTVWXYZẞ]+$/u.test(token)) {
        return { ok: false, reason: "invalid", digit, token };
      }
      const previous = seen.get(token);
      if (previous !== undefined) {
        return { ok: false, reason: "duplicate", digit, token, otherDigit: previous };
      }
      seen.set(token, digit);
    }
    digits.push(tokens);
  }
  return { ok: true, digits };
}

function isStoredProfile(value: unknown): value is MajorAssignmentProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<MajorAssignmentProfile>;
  if (profile.schemaVersion !== 1 || !Number.isSafeInteger(profile.revision) || (profile.revision ?? -1) < 0) return false;
  if (!Array.isArray(profile.digits)) return false;
  return validateMajorAssignments(profile.digits.map((row) => Array.isArray(row) ? row.join(",") : "")).ok;
}

export async function loadMajorAssignment(language: MajorSystemLanguage): Promise<MajorAssignmentProfile> {
  const raw = await AsyncStorage.getItem(`${STORAGE_PREFIX}${language}`);
  if (raw === null) return { schemaVersion: 1, revision: 0, digits: defaultMajorAssignments(language) };
  const parsed: unknown = JSON.parse(raw);
  if (!isStoredProfile(parsed)) throw new Error("Invalid stored major assignment profile");
  return { schemaVersion: 1, revision: parsed.revision, digits: cloneDigits(parsed.digits) };
}

/** Gespeicherte Revision ermöglicht M5/M6, veraltete MJ-Wörter später zu erkennen. */
export async function saveMajorAssignment(
  language: MajorSystemLanguage,
  digits: MajorAssignmentDigits,
  currentRevision: number,
): Promise<MajorAssignmentProfile> {
  const validation = validateMajorAssignments(formatMajorAssignmentDraft(digits));
  if (!validation.ok) throw new Error(`Invalid major assignment: ${validation.reason}`);
  const profile: MajorAssignmentProfile = {
    schemaVersion: 1,
    revision: currentRevision + 1,
    digits: validation.digits,
  };
  await AsyncStorage.setItem(`${STORAGE_PREFIX}${language}`, JSON.stringify(profile));
  return profile;
}
