/**
 * M7.15: review-only editable default catalogue for DE with optional EN fallback.
 * No storage is touched here: this pure planner can be tested without Expo.
 * The catalogue's phonetic codes come from the V10 audit, not the app's older
 * spelling estimator. Installation is restricted to UNMODIFIED M4 assignments.
 */
import catalog from "../data/majorDefaultCatalogData.js";
import type { MajorListEntries, MajorListEntry } from "./majorListStorage";
import type { MajorSystemLanguage } from "../types/settings";

export const MAJOR_DEFAULT_CATALOG_ID = catalog.catalogId;
export const MAJOR_DEFAULT_CATALOG_VERSION = catalog.catalogVersion;
export const MAJOR_DEFAULT_CATALOG_STATE = catalog.catalogState;

export type MajorDefaultImportReport = {
  entries: MajorListEntries;
  added: number;
  reserved: number;
  skippedExisting: number;
  skippedLanguage: number;
  skippedConflict: number;
  skippedInvalid: number;
};

const keyOf = (word: string): string => word.trim().normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ");
// V10 records two explicitly documented segmentation exceptions. They stay
// unreviewed and are NOT used to relax validation for user-typed replacements.
const documentedBoundaryExceptions: Record<number, string> = {
  216: "Handschuh", 416: "Radschraube",
};
const validCode = (code: string, number: number, symbol: string): boolean =>
  code === String(number) ||
  (number >= 100 && code.length > 3 && code.startsWith(String(number))) ||
  documentedBoundaryExceptions[number] === symbol;
const isLanguage = (value: unknown): value is MajorSystemLanguage => value === "de" || value === "en";

/** Reject altered phonetic assignments until we have a reliable sound-by-sound
 * remapping for V10. A changed revision with IDENTICAL digits is fine. */
export function isDefaultMajorAssignment(
  digits: readonly (readonly string[])[], expected: readonly (readonly string[])[],
): boolean {
  return digits.length === 10 && digits.every((row, index) =>
    row.length === expected[index]?.length && row.every((token, j) => token === expected[index][j]));
}

/** Only fill blank slots of ONE 100-number block. Every caller must first check
 * the active user assignment and call updateMajorList for atomic persistence. */
export function planMajorDefaultImport(options: {
  start: number;
  current: MajorListEntries;
  blockedWords: ReadonlySet<string>;
  allowEnglish: boolean;
  deAssignmentRevision: number;
  enAssignmentRevision: number;
}): MajorDefaultImportReport {
  const { start, current, blockedWords, allowEnglish, deAssignmentRevision, enAssignmentRevision } = options;
  if (!Number.isInteger(start) || start < 0 || start > 900 || start % 100 !== 0) {
    throw new RangeError("Catalogue import requires a valid 100-number block");
  }
  if (catalog.catalogState !== "QUALITY_REVIEW_ONLY_EDITABLE_DEFAULT") {
    throw new Error("Unexpected MJ catalogue approval state");
  }
  const entries = { ...current };
  const seen = new Set([...blockedWords].map(keyOf));
  for (const item of Object.values(current)) seen.add(keyOf(item.symbol));
  let added = 0, reserved = 0, skippedExisting = 0;
  let skippedLanguage = 0, skippedConflict = 0, skippedInvalid = 0;

  for (const item of catalog.entries) {
    const [number, kind, display] = item;
    if (number < start || number >= start + 100) continue;
    const key = String(number);
    if (entries[key]) { skippedExisting++; continue; }
    if (!display?.trim() || seen.has(keyOf(display))) { skippedConflict++; continue; }
    let next: MajorListEntry | null = null;
    if (kind === "single") {
      const [, , symbol, language, phoneticCode] = item;
      if (language === "en" && !allowEnglish) { skippedLanguage++; continue; }
      if (!isLanguage(language) || !validCode(phoneticCode, number, symbol)) { skippedInvalid++; continue; }
      next = {
        value: key, symbol, kind: "single", reviewed: false,
        wordLanguage: language, assignmentRevision: language === "de" ? deAssignmentRevision : enAssignmentRevision,
        source: "default", catalogVersion: catalog.catalogVersion,
      };
    } else if (kind === "two_word_reserve") {
      const [, , , first, second, scene] = item;
      const [leftNumber, leftSymbol, leftLanguage, leftCode] = first;
      const [rightNumber, rightSymbol, rightLanguage, rightCode] = second;
      if (!allowEnglish && (leftLanguage === "en" || rightLanguage === "en")) { skippedLanguage++; continue; }
      // The two parts must each have their OWN exact, separately counted code.
      if (number < 100 || leftNumber !== Math.floor(number / 10) || rightNumber !== number % 10 ||
        leftCode !== String(leftNumber) || rightCode !== String(rightNumber) ||
        display !== `${leftSymbol} + ${rightSymbol}` ||
        !isLanguage(leftLanguage) || !isLanguage(rightLanguage)) { skippedInvalid++; continue; }
      next = {
        value: key, symbol: display, kind: "two_word_reserve", reviewed: false,
        parts: [
          { value: leftNumber, symbol: leftSymbol, wordLanguage: leftLanguage },
          { value: rightNumber, symbol: rightSymbol, wordLanguage: rightLanguage },
        ],
        scene, assignmentRevision: deAssignmentRevision, source: "default",
        catalogVersion: catalog.catalogVersion,
      };
    } else {
      skippedInvalid++; continue;
    }
    entries[key] = next;
    seen.add(keyOf(display));
    added++;
    if (kind === "two_word_reserve") reserved++;
  }
  return { entries, added, reserved, skippedExisting, skippedLanguage, skippedConflict, skippedInvalid };
}

/** Seed all blocks in order, including collision checks against earlier blocks.
 * The operation never replaces a previously stored word. */
export function planMajorDefaultImportAll(options: Omit<Parameters<typeof planMajorDefaultImport>[0], "start">): MajorDefaultImportReport {
  let current = options.current;
  const total: MajorDefaultImportReport = {
    entries: current, added: 0, reserved: 0, skippedExisting: 0,
    skippedLanguage: 0, skippedConflict: 0, skippedInvalid: 0,
  };
  for (let start = 0; start <= 900; start += 100) {
    const step = planMajorDefaultImport({ ...options, start, current });
    current = step.entries;
    total.added += step.added;
    total.reserved += step.reserved;
    total.skippedExisting += step.skippedExisting;
    total.skippedLanguage += step.skippedLanguage;
    total.skippedConflict += step.skippedConflict;
    total.skippedInvalid += step.skippedInvalid;
  }
  return { ...total, entries: current };
}
