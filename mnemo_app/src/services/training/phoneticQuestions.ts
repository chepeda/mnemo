import metadata from "../../data/letterPhonetics.json";
import type { AppLanguage } from "../../types/settings";
import type { RandomSource, TrainingSource } from "../../types/training";
import type { RecallQuestion } from "./listTrainerEngine";
import { mnemonicComparisonKey } from "./mnemonicCompletion";
import { shuffled } from "./random";

type LetterMetadata = { names: Record<AppLanguage, string>; group: string };
const letters: Readonly<Record<string, Readonly<Record<string, LetterMetadata>>>> = metadata;

const nearbyGroups = [
  ["a", "e", "i", "o", "u"],
  ["b", "p", "v", "f", "w"],
  ["d", "t", "z", "s", "ps"],
  ["g", "k", "h", "ks"],
  ["l", "r", "m", "n", "j"],
];

export function phoneticQuestions(sources: readonly TrainingSource[], random: RandomSource): RecallQuestion[] {
  const candidates = sources.flatMap(source => {
    if (source.kind !== "regular") return [];
    const inventory = letters[source.subtype];
    if (!inventory) return [];
    return source.entries.flatMap(entry => {
      const letter = inventory[entry.value];
      if (!letter || !Object.hasOwn(inventory, entry.value)) return [];
      const details = { name: letter.names[source.language], sourceName: source.name };
      return [{ source, entry, group: letter.group, details }];
    });
  });
  if (new Set(candidates.map(candidate => candidate.entry.value)).size < 4) return [];

  const identitiesByMnemonic = new Map<string, Set<string>>();
  for (const { source, entry } of candidates) {
    for (const mnemonic of entry.mnemonics) {
      const key = mnemonicComparisonKey(mnemonic);
      if (!key) continue;
      const identities = identitiesByMnemonic.get(key) ?? new Set<string>();
      identities.add(JSON.stringify([source.id, entry.value]));
      identitiesByMnemonic.set(key, identities);
    }
  }
  return candidates.flatMap(candidate => {
    const { source, entry, group } = candidate;
    const prompt = entry.mnemonics.find(word => identitiesByMnemonic.get(mnemonicComparisonKey(word))?.size === 1);
    if (!prompt) return [];

    const nearby = nearbyGroups.find(groups => groups.includes(group));
    const ranked = shuffled(candidates.filter(other => other.entry.value !== entry.value), random);
    const used = new Set([source.id]);
    const options = [candidate];
    const score = (other: typeof candidate) =>
      (other.group === group ? 0 : nearby?.includes(other.group) ? 2 : 4) + Number(used.has(other.source.id));
    while (options.length < 4) {
      ranked.sort((a, b) => score(a) - score(b));
      const best = ranked.shift()!;
      if (options.some(option => option.entry.value === best.entry.value)) continue;
      options.push(best);
      used.add(best.source.id);
    }
    return [{
      id: JSON.stringify([source.id, entry.id]), source, kind: "choice", phonetic: true,
      prompt, answers: [{ value: entry.value }],
      options: shuffled(options.map(option => option.entry.value), random),
      optionDetails: Object.fromEntries(options.map(option => [option.entry.value, option.details])),
    }];
  });
}
