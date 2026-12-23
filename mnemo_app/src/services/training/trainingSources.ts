import { listTypeForSubtype } from "../../config/mode1DrawerTree";
import { getLocalizedItemDescription } from "../../i18n/scienceMetadata";
import type { SavedList } from "../../types/lists";
import type { AppLanguage, InheritanceMode } from "../../types/settings";
import type { TrainingSource } from "../../types/training";
import { getLocalizedListName } from "../../utils/listName";
import { inheritSharedOperatorMnemonics } from "../../utils/mode1ListHelpers";
import { isMajorValue, type MajorListEntries } from "../majorListStorage";

export function regularTrainingSources(lists: SavedList[], language: AppLanguage, inheritance: InheritanceMode): TrainingSource[] {
  const byId = new Map<string, SavedList>();
  for (const list of lists) {
    if (listTypeForSubtype(list.subtype) !== list.listType || typeof list.name !== "string" || !list.name.trim() ||
        (typeof list.id !== "string" && !Number.isSafeInteger(list.id))) continue;
    const id = String(list.id);
    if (id && !byId.has(id)) byId.set(id, list);
  }
  // Match the editor opening the first current record for a saved identity.
  const current = [...byId.values()];
  return [...byId].map(([id, list]) => ({
    kind: "regular", id, category: list.listType, subtype: list.subtype,
    name: getLocalizedListName(list.name, list.subtype, language), language,
    entries: inheritSharedOperatorMnemonics(list.items, current, inheritance, list.subtype).map(item => ({
      id: item.id, value: item.value, mnemonics: [...item.mnemonics],
      description: getLocalizedItemDescription(item, list.subtype, language),
    })),
  }));
}

export function majorTrainingSource(
  entries: MajorListEntries, keys: readonly string[], name: string, language: AppLanguage,
  secondaryLanguage: AppLanguage | null,
): TrainingSource {
  return {
    kind: "major", category: "major", id: "major:" + language, name, language, secondaryLanguage,
    entries: keys.filter(isMajorValue).map(value => ({
      id: value, value, mnemonics: entries[value] ? [entries[value].symbol] : [],
    })),
  };
}
