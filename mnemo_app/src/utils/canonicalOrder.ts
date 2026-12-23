import type { ListSubtype } from "../types/lists";
import { majorPositions, supplementalZeros } from "./numericPositions";

const punctuation = [...".,:;!?'\"`()[]{}<>+-*/=%&|^~\\_@#$"];

function positions(values: readonly string[]) {
  return new Map(values.map((value, index) => [value, index]));
}

const specialRank = positions(punctuation);
const majorRank = positions(majorPositions);
const ordinaryRank = positions(majorPositions.slice(0, supplementalZeros.length + 101));

export function canonicalItems<T extends { value: string }>(subtype: ListSubtype | "major", items: readonly T[]): T[] {
  const rank = subtype === "specialCharacters" ? specialRank
    : subtype === "zeroToHundred" ? ordinaryRank : subtype === "major" ? majorRank : undefined;
  if (!rank) return [...items];
  // Unknown legacy values remain in their relative order after canonical rows.
  return [...items].sort((a, b) => (rank.get(a.value) ?? rank.size) - (rank.get(b.value) ?? rank.size));
}
