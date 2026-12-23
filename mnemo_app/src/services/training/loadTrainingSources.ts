import { majorPositions } from "../../utils/numericPositions";
import type { ListSubtype } from "../../types/lists";
import { canonicalTrainingSubtypes } from "../../config/trainingNavigation";
import { listTypeForSubtype } from "../../config/mode1DrawerTree";
import { getAutomaticListName } from "../../utils/listName";
import type { AppSettings } from "../../types/settings";
import { initializeMajorDefaultsOnce } from "../majorDefaultInitialization";
import { loadStoredLists } from "../listStorage";
import { recallAvailability } from "./listTrainerEngine";
import { majorTrainingSource, regularTrainingSources } from "./trainingSources";

export async function loadTrainingSources(settings: AppSettings, majorName: string, includeMajor = true) {
  const ordinary = await loadStoredLists({ persistMigration: false, requireSavedIdentity: true });
  const seen = new Set<ListSubtype>();
  // Match Mode 1's first record for each category/subtype, for both training and inheritance.
  const current = ordinary.filter(list => {
    if (seen.has(list.subtype) || listTypeForSubtype(list.subtype) !== list.listType) return false;
    seen.add(list.subtype);
    return true;
  });
  const savedSources = regularTrainingSources(current, settings.language, settings.inheritanceMode);
  const sources = canonicalTrainingSubtypes.flatMap(subtype => savedSources.flatMap(source =>
    source.kind === "regular" && source.subtype === subtype && recallAvailability(source).reverse > 0
      ? [{ ...source, id: subtype, name: getAutomaticListName(subtype, settings.language) }]
      : []));
  const savedSubtypes = [...seen];
  if (!includeMajor || !settings.majorSystemEnabled) return { sources, savedSubtypes, majorUnavailable: false };

  const language = settings.majorSystemLanguage;
  const fallback = settings.majorSystemSecondaryLanguage;
  try {
    const entries = await initializeMajorDefaultsOnce(language, fallback === "en", { preview: true });
    const keys = majorPositions;
    const source = majorTrainingSource(entries, keys, majorName, language, fallback);
    if (recallAvailability(source).reverse === 0) return { sources, savedSubtypes, majorUnavailable: true };
    return { sources: [source, ...sources], savedSubtypes, majorUnavailable: false };
  } catch {
    return { sources, savedSubtypes, majorUnavailable: true };
  }
}
