import { canonicalItems } from "../../utils/canonicalOrder";
import { majorPositions } from "../../utils/numericPositions";
import type { ExportSnapshot, MajorExportEntry } from "../../types/export";
import type { AssociationItem, ListSubtype, ListType, SavedList } from "../../types/lists";
import type { AppLanguage, InheritanceMode, MajorSystemLanguage } from "../../types/settings";
import type { MajorAssignmentProfile } from "../majorAssignmentStorage";
import type { MajorListEntries } from "../majorListStorage";
import { getLocalizedItemDescription } from "../../i18n/scienceMetadata";
import { getLocalizedListName } from "../../utils/listName";

const exchange = { format: "mnemo-list", schemaVersion: 1 } as const;

function omitUndefined<T extends object>(record: T): T {
  for (const key of Object.keys(record) as (keyof T)[]) {
    if (record[key] === undefined) delete record[key];
  }
  return record;
}

export function createSymbolExportSnapshot({
  name, category, subtype, interfaceLanguage, inheritanceMode, items, savedList,
}: {
  name: string;
  category: ListType;
  subtype: ListSubtype;
  interfaceLanguage: AppLanguage;
  inheritanceMode: InheritanceMode;
  items: readonly AssociationItem[];
  savedList?: Pick<SavedList, "id" | "createdAt">;
}): ExportSnapshot | null {
  if (items.length === 0) return null;

  return {
    ...exchange, name, category, subtype, interfaceLanguage, inheritanceMode,
    displayName: getLocalizedListName(name, subtype, interfaceLanguage),
    ...(savedList && { savedList: { id: savedList.id, createdAt: savedList.createdAt } }),
    entries: canonicalItems(subtype, items).map(item => omitUndefined({
      id: item.id,
      value: item.value,
      meaning: item.meaning,
      transcription: item.transcription,
      displayDescription: getLocalizedItemDescription(item, subtype, interfaceLanguage),
      mnemonics: [...item.mnemonics],
      sharedOperatorKey: item.sharedOperatorKey,
      sharedInheritanceEnabled: item.sharedInheritanceEnabled,
      groupId: item.groupId,
      groupRole: item.groupRole,
      pairId: item.pairId,
      pairRole: item.pairRole,
    })),
  };
}

export function createMajorExportSnapshot({
  name, interfaceLanguage, language, secondaryLanguage, entries, drafts, profiles,
}: {
  name: string;
  interfaceLanguage: AppLanguage;
  language: MajorSystemLanguage;
  secondaryLanguage: MajorSystemLanguage | null;
  entries: MajorListEntries;
  drafts: Readonly<Record<string, string>>;
  profiles: { language: MajorSystemLanguage; profile: MajorAssignmentProfile }[];
}): ExportSnapshot {
  // Block navigation is a viewport onto the active language's 0–999 list.
  const exportEntries = majorPositions.map((value): MajorExportEntry => {
    const draft = drafts[value];
    if (draft !== undefined) return { value, mnemonics: [draft], draft: true };

    const entry = entries[value];
    if (!entry) return { value, mnemonics: [] };
    return {
      value: entry.value,
      mnemonics: [entry.symbol],
      major: omitUndefined({
        kind: entry.kind,
        parts: entry.parts?.map(part => ({
          value: String(part.value), symbol: part.symbol, wordLanguage: part.wordLanguage,
        })),
        scene: entry.scene,
        catalogVersion: entry.catalogVersion,
        reviewed: entry.reviewed,
        assignmentRevision: entry.assignmentRevision,
        wordLanguage: entry.wordLanguage,
        source: entry.source,
      }),
    };
  });
  const assignmentLanguages = new Set([language, secondaryLanguage]);
  for (const entry of exportEntries) {
    if (entry.major?.wordLanguage) assignmentLanguages.add(entry.major.wordLanguage);
    for (const part of entry.major?.parts ?? []) assignmentLanguages.add(part.wordLanguage);
  }
  return {
    ...exchange, category: "major", name, displayName: name, interfaceLanguage,
    majorLanguage: language, secondaryLanguage, entries: exportEntries,
    assignments: profiles.filter(profile => assignmentLanguages.has(profile.language))
      .map(({ language, profile }) => ({
        language, revision: profile.revision, digits: profile.digits.map(row => [...row]),
      })),
  };
}
