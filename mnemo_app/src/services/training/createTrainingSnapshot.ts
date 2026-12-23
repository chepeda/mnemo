import { canonicalItems } from "../../utils/canonicalOrder";
import alphabets from "../../data/trainingAlphabets.json";
import { canonicalTrainingSubtypes, fixedRecallDirection, type RecallMode } from "../../config/trainingNavigation";
import type { RecallConfiguration, TrainingSnapshot, TrainingSource } from "../../types/training";

const canonicalPosition = (source: TrainingSource) =>
  source.kind === "major" ? -1 : canonicalTrainingSubtypes.indexOf(source.subtype);

function orderedEntries(source: TrainingSource, mode: RecallMode) {
  if (source.kind === "major") return canonicalItems("major", source.entries);
  if (!fixedRecallDirection(mode) && source.subtype !== "hiragana" && source.subtype !== "katakana") {
    return canonicalItems(source.subtype, source.entries);
  }
  const alphabet = (alphabets as Record<string, string[]>)[source.subtype];
  if (!alphabet) return source.entries;
  const ranks = new Map(alphabet.map((value, i) => [value, i]));
  return [...source.entries].sort((a, b) => (ranks.get(a.value) ?? Infinity) - (ranks.get(b.value) ?? Infinity));
}

export function createTrainingSnapshot(
  selection: TrainingSource | readonly TrainingSource[], configuration: RecallConfiguration, phonetic = false, mode: RecallMode = "general",
): TrainingSnapshot {
  const sources: readonly TrainingSource[] = "kind" in selection ? [selection] : selection;
  return Object.freeze({
    sources: Object.freeze([...sources].sort((a, b) => canonicalPosition(a) - canonicalPosition(b)).map(source => Object.freeze({
      ...source,
      entries: Object.freeze(orderedEntries(source, mode).map(entry => Object.freeze({
        ...entry,
        mnemonics: Object.freeze(entry.mnemonics.filter(mnemonic => mnemonic.trim().length > 0)),
      }))),
    }))),
    configuration: Object.freeze({ ...configuration, direction: fixedRecallDirection(mode) ?? (phonetic ? "reverse" : configuration.direction) }),
    mode,
    phonetic: phonetic || mode === "letters",
  });
}
