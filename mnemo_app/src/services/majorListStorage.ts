import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MajorSystemLanguage } from "../types/settings";

/** M6: isolated from ordinary lists, list order, and inheritance. */
export type MajorListPart = { value: number; symbol: string; wordLanguage: MajorSystemLanguage };

export type MajorListEntry = {
  kind?: "single" | "two_word_reserve";
  parts?: [MajorListPart, MajorListPart];
  scene?: string;
  catalogVersion?: string;
  value: string;
  symbol: string;
  reviewed: boolean;
  assignmentRevision: number;
  /** Optional: a fallback noun is written in the secondary language. */
  wordLanguage?: MajorSystemLanguage;
  /** Historical AI entries remain readable; no new ones are generated. */
  source: "ai" | "manual" | "dictionary" | "default";
};
export type MajorListEntries = Record<string, MajorListEntry>;

type MajorListRecord = {
  schemaVersion: 1;
  entries: MajorListEntries;
};
const KEY = "@mnemo_major_list_v1_";

export function majorWordKey(word: string): string {
  return word.trim().normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ");
}

export function isMajorValue(value: string): boolean {
  return /^(0{1,4}|[1-9]\d{0,2})$/.test(value);
}

export async function loadMajorList(language: MajorSystemLanguage): Promise<MajorListEntries> {
  const raw = await AsyncStorage.getItem(`${KEY}${language}`);
  if (raw === null) return {};
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" ||
    (parsed as MajorListRecord).schemaVersion !== 1 ||
    typeof (parsed as MajorListRecord).entries !== "object" ||
    (parsed as MajorListRecord).entries === null) {
    throw new Error("Invalid saved MJ list");
  }
  const entries = (parsed as MajorListRecord).entries;
  const result: MajorListEntries = {};
  const seen = new Set<string>();
  for (const [key, value] of Object.entries(entries)) {
    if (!isMajorValue(key) || !value || value.value !== key ||
      typeof value.symbol !== "string" || !value.symbol.trim() ||
      typeof value.reviewed !== "boolean" ||
      (value.wordLanguage !== undefined && value.wordLanguage !== "de" && value.wordLanguage !== "en") ||
      (value.source !== "ai" && value.source !== "manual" && value.source !== "dictionary" && value.source !== "default") ||
      (value.kind !== undefined && value.kind !== "single" && value.kind !== "two_word_reserve") ||
      (value.catalogVersion !== undefined && (typeof value.catalogVersion !== "string" || !value.catalogVersion)) ||
      !Number.isSafeInteger(value.assignmentRevision) || value.assignmentRevision < 0) {
      throw new Error("Invalid saved MJ entry");
    }
    // Two-word reserves must remain structured and are NEVER fed to the
    // single-word phonetic validator as a joined string.
    if (value.kind === "two_word_reserve") {
      const parts = value.parts;
      if ((value.source !== "default" && value.source !== "manual") || !Array.isArray(parts) || parts.length !== 2 ||
        !/^[1-9]\d{2}$/.test(key) || !parts.every((part) => part && Number.isInteger(part.value) &&
          part.value >= 0 && part.value <= 99 && typeof part.symbol === "string" &&
          part.symbol.trim() && (part.wordLanguage === "de" || part.wordLanguage === "en")) ||
        parts[0].value !== Math.floor(Number(key) / 10) ||
        parts[1].value !== Number(key) % 10 ||
        value.symbol !== `${parts[0].symbol} + ${parts[1].symbol}`) {
        throw new Error("Invalid saved MJ two-word reserve");
      }
    } else if (value.parts !== undefined) {
      throw new Error("Unexpected MJ reserve parts on a single-word entry");
    }
    const normalized = majorWordKey(value.symbol);
    if (seen.has(normalized)) throw new Error("Duplicate saved MJ symbol");
    seen.add(normalized);
    result[key] = { ...value, symbol: value.symbol.trim() };
  }
  return result;
}

export async function saveMajorList(
  language: MajorSystemLanguage,
  entries: MajorListEntries,
): Promise<void> {
  await AsyncStorage.setItem(`${KEY}${language}`, JSON.stringify({ schemaVersion: 1, entries }));
}

/** MJ is language-partitioned, but ordinary number lists must not reuse
 * words already assigned in EITHER language. Other list types are unaffected. */
export async function loadAllMajorListSymbols(): Promise<Set<string>> {
  const [de, en] = await Promise.all([loadMajorList("de"), loadMajorList("en")]);
  const positions = new Map<string, string[]>();
  for (const [language, entries] of [["DE", de], ["EN", en]] as const) {
    for (const entry of Object.values(entries)) {
      const key = majorWordKey(entry.symbol);
      const word = entry.wordLanguage?.toUpperCase();
      const label = word && word !== language ? language + " (" + word + ")" : language;
      positions.set(key, [...(positions.get(key) ?? []), label + " · " + entry.value]);
    }
  }
  return Object.assign(new Set(positions.keys()), { positions });
}

export function majorNumberSymbolSet(
  lists: readonly { listType: string; items: readonly { mnemonics: string[] }[] }[],
): Set<string> {
  return new Set(lists.filter((list) => list.listType === "numbers")
    .flatMap((list) => list.items.flatMap((item) => item.mnemonics))
    .map(majorWordKey).filter(Boolean));
}

/** A candidate must be distinct from every other MJ entry and every normal number symbol. */
export function majorSymbolConflict(
  candidate: string,
  value: string,
  entries: MajorListEntries,
  numberSymbols: Set<string>,
): boolean {
  const key = majorWordKey(candidate);
  return !key || numberSymbols.has(key) || Object.values(entries)
    .some((entry) => entry.value !== value && majorWordKey(entry.symbol) === key);
}

/** Serialize MJ writes per language. Reread immediately before modifying
 * to preserve edits made by an earlier queued operation. */
const writeQueues: Partial<Record<MajorSystemLanguage, Promise<unknown>>> = {};

export async function updateMajorList(
  language: MajorSystemLanguage,
  update: (latest: MajorListEntries) => Promise<MajorListEntries> | MajorListEntries,
): Promise<MajorListEntries> {
  const previous = writeQueues[language] ?? Promise.resolve();
  const task = previous.catch(() => undefined).then(async () => {
    const latest = await loadMajorList(language);
    const next = await update(latest);
    await saveMajorList(language, next);
    return next;
  });
  writeQueues[language] = task;
  return task;
}
