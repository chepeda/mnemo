import AsyncStorage from "@react-native-async-storage/async-storage";

import { canonicalTrainingSubtypes, isRecallVariant, recallVariants, type RecallFamily, type RecallMode } from "../../config/trainingNavigation";
import type { RecallConfiguration, SurvivalVariant } from "../../types/training";
import { defaultTimings, isSurvivalTiming, type SurvivalTiming } from "./difficultyProfiles";
import { classicSystems, type ClassicSystem } from "./sequenceGenerator";

export const defaultRecall: RecallConfiguration = Object.freeze({
  direction: "forward", order: "random", scope: "all", repeatIncorrect: true,
});

export function recallDefaults(mode: RecallMode): RecallConfiguration {
  return isRecallVariant("letters", mode) ? { ...defaultRecall, order: "original" } : defaultRecall;
}

export type SurvivalPreferences = Readonly<{ timing: SurvivalTiming; system: ClassicSystem }>;
type RecallPreferenceKey = "recall" | `recall-${Exclude<RecallMode, "general">}`;
export type TrainingPreferencesByMode = Record<RecallPreferenceKey, RecallConfiguration> & Record<SurvivalVariant, SurvivalPreferences>;
type Mode = keyof TrainingPreferencesByMode;
const key = (mode: Mode) => "@mnemo_training_preferences_v1_" + mode;
const isRecallMode = (mode: Mode) => mode === "recall" || mode.startsWith("recall-");
const selectionKey = "@mnemo_training_recall_sources_v1";
const variantKey = (family: RecallFamily) => "@mnemo_training_recall_variant_v1_" + family;

export async function loadRecallVariant(family: RecallFamily): Promise<RecallMode> {
  const saved = await AsyncStorage.getItem(variantKey(family));
  return isRecallVariant(family, saved) ? saved : recallVariants[family][0];
}

export async function saveRecallVariant(family: RecallFamily, mode: RecallMode): Promise<void> {
  if (!isRecallVariant(family, mode)) throw new RangeError("Invalid training variant");
  await AsyncStorage.setItem(variantKey(family), mode);
}

export async function loadRecallSelection(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(selectionKey);
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    return Array.isArray(saved) ? ["major", ...canonicalTrainingSubtypes].filter(id => saved.includes(id)) : [];
  } catch {
    return [];
  }
}

export async function saveRecallSelection(selection: readonly string[]): Promise<void> {
  const ordered = ["major", ...canonicalTrainingSubtypes].filter(id => selection.includes(id));
  await AsyncStorage.setItem(selectionKey, JSON.stringify(ordered));
}

export function defaultSurvival(variant: SurvivalVariant): SurvivalPreferences {
  return { timing: defaultTimings[variant], system: "digits" };
}

export function isRecallConfiguration(value: unknown): value is RecallConfiguration {
  if (!value || typeof value !== "object") return false;
  const { direction, order, scope, repeatIncorrect } = value as RecallConfiguration;
  return (direction === "forward" || direction === "reverse") &&
    (order === "original" || order === "random") &&
    (scope === "all" || scope === 10 || scope === 20 || scope === 50) &&
    typeof repeatIncorrect === "boolean";
}

export function isSurvivalPreferences(value: unknown): value is SurvivalPreferences {
  if (!value || typeof value !== "object") return false;
  const { timing, system } = value as SurvivalPreferences;
  return isSurvivalTiming(timing) && classicSystems.includes(system);
}

export async function loadTrainingPreferences<M extends Mode>(mode: M): Promise<TrainingPreferencesByMode[M] | undefined> {
  const raw = await AsyncStorage.getItem(key(mode));
  if (!raw) return;
  try {
    const value: unknown = JSON.parse(raw);
    if (isRecallMode(mode) ? isRecallConfiguration(value) : isSurvivalPreferences(value)) return value as TrainingPreferencesByMode[M];
  } catch {
    // An unreadable preference has the same effect as an unset preference.
  }
}

export async function saveTrainingPreferences<M extends Mode>(mode: M, preferences: TrainingPreferencesByMode[M]): Promise<void> {
  if (!(isRecallMode(mode) ? isRecallConfiguration(preferences) : isSurvivalPreferences(preferences))) {
    throw new RangeError("Invalid training preferences");
  }
  await AsyncStorage.setItem(key(mode), JSON.stringify(preferences));
}
