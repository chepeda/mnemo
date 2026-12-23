import type { SavedList } from "../types/lists";

/** A typed error lets the UI translate collision messages without parsing strings. */
export class MajorNumberCollisionError extends Error {
  readonly symbol: string;
  readonly number: string;
  readonly positions: string[];
  constructor(symbol: string, number: string, positions: string[] = []) {
    super(`MJ 0–999: the word "${symbol}" is already used (number ${number}).`);
    this.name = "MajorNumberCollisionError";
    this.positions = positions;
    this.symbol = symbol;
    this.number = number;
  }
}

/** Pure, testable reverse collision guard; does not modify any saved list. */
export type NewNumberMajorCollision = { symbol: string; number: string };

export function normalizedMajorSymbol(word: string): string {
  return word.trim().normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ");
}

export function majorLocations(symbols: ReadonlySet<string> & { positions?: Map<string, string[]> }, word: string) {
  return symbols.positions?.get(normalizedMajorSymbol(word)) ?? [];
}

/** Only check newly introduced numbers-word associations. Historic collisions
 * are kept intact so unrelated edits and autosaves never erase or block old data. */
export function findNewNumberMajorCollision(
  before: readonly SavedList[],
  after: readonly SavedList[],
  majorSymbols: ReadonlySet<string>,
): NewNumberMajorCollision | null {
  if (majorSymbols.size === 0) return null;
  const original = new Set<string>();
  const idFor = (list: SavedList, item: SavedList["items"][number], word: string) =>
    JSON.stringify([list.id, item.id, normalizedMajorSymbol(word)]);
  for (const list of before) {
    if (list.listType !== "numbers") continue;
    for (const item of list.items) {
      for (const mnemonic of item.mnemonics) original.add(idFor(list, item, mnemonic));
    }
  }
  for (const list of after) {
    if (list.listType !== "numbers") continue;
    for (const item of list.items) {
      for (const mnemonic of item.mnemonics) {
        const key = normalizedMajorSymbol(mnemonic);
        if (key && majorSymbols.has(key) && !original.has(idFor(list, item, mnemonic))) {
          return { symbol: mnemonic.trim(), number: item.value };
        }
      }
    }
  }
  return null;
}
