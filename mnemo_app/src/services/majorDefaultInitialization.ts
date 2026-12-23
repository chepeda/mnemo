/**
 * M7.15 — one-time provisioning of the DE-first V10 draft catalogue.
 * This is NOT an editorial approval of the catalogue. It is a user's editable
 * starting point. No network call or AI generation is involved.
 *
 * This marker lives separately from the list: after a user deletes a word,
 * opening Mnemo again must NOT silently restore it. Previously saved entries
 * are never overwritten by this migration.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MajorSystemLanguage } from "../types/settings";
import { defaultMajorAssignments, loadMajorAssignment } from "./majorAssignmentStorage";
import { isDefaultMajorAssignment, planMajorDefaultImportAll } from "./majorDefaultCatalog";
import {
  loadMajorList, majorNumberSymbolSet, majorWordKey, updateMajorList,
  type MajorListEntries,
} from "./majorListStorage";
import { loadStoredLists } from "./listStorage";

const DEFAULT_SEED_MARKER = "@mnemo_major_v10_seeded_v1_de";

/** EN-only defaults are not in V10 yet; a DE-first list can include EN fallback. */
export async function initializeMajorDefaultsOnce(
  language: MajorSystemLanguage,
  allowEnglish: boolean,
  { preview = false } = {},
): Promise<MajorListEntries> {
  if (language !== "de") return loadMajorList(language);
  if (await AsyncStorage.getItem(DEFAULT_SEED_MARKER)) return loadMajorList("de");

  const [de, en, ordinary, separateEnglish] = await Promise.all([
    loadMajorAssignment("de"), loadMajorAssignment("en"),
    loadStoredLists({ persistMigration: !preview }), loadMajorList("en"),
  ]);
  // Do not silently seed words which would be invalid after a custom
  // mapping. The user can still edit their existing list manually.
  if (!isDefaultMajorAssignment(de.digits, defaultMajorAssignments("de")) ||
    (allowEnglish && !isDefaultMajorAssignment(en.digits, defaultMajorAssignments("en")))) {
    return loadMajorList("de");
  }

  const blocked = majorNumberSymbolSet(ordinary);
  for (const entry of Object.values(separateEnglish)) blocked.add(majorWordKey(entry.symbol));
  const withDefaults = (current: MajorListEntries) => planMajorDefaultImportAll({
    current, blockedWords: blocked, allowEnglish,
    deAssignmentRevision: de.revision, enAssignmentRevision: en.revision,
  }).entries;
  if (preview) return withDefaults(await loadMajorList("de"));
  const entries = await updateMajorList("de", withDefaults);
  // Set this ONLY after the list is persisted, so a crash never records an
  // initialization that didn't actually happen.
  await AsyncStorage.setItem(DEFAULT_SEED_MARKER, "done");
  return entries;
}
