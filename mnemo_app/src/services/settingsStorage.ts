import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  AppLanguage,
  AppTheme,
  AppSettings,
  InheritanceMode,
  MajorSystemLanguage,
} from "../types/settings";

const SETTINGS_STORAGE_KEY = "@mnemo_app_settings_v1";

export const DEFAULT_APP_SETTINGS: AppSettings = {
  inheritanceMode: "custom",
  language: "en",
  theme: "nightBlue",
  majorSystemEnabled: false,
  majorSystemLanguage: "de",
  majorSystemSecondaryLanguage: null,
};

function isInheritanceMode(value: unknown): value is InheritanceMode {
  return value === "custom" || value === "allOn" || value === "allOff";
}

function isAppLanguage(value: unknown): value is AppLanguage {
  return value === "de" || value === "en";
}

function isMajorSystemLanguage(value: unknown): value is MajorSystemLanguage {
  return value === "de" || value === "en";
}

function isAppTheme(value: unknown): value is AppTheme {
  return value === "classic" || value === "classicInverted" || value === "nightBlue" || value === "warmBeige";
}

function normalizeSettings(value: unknown): AppSettings {
  const candidate =
    value !== null && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};

  const majorSystemLanguage = isMajorSystemLanguage(candidate.majorSystemLanguage)
    ? candidate.majorSystemLanguage : DEFAULT_APP_SETTINGS.majorSystemLanguage;
  const majorSystemSecondaryLanguage = isMajorSystemLanguage(candidate.majorSystemSecondaryLanguage) &&
    candidate.majorSystemSecondaryLanguage !== majorSystemLanguage
    ? candidate.majorSystemSecondaryLanguage : null;

  return {
    inheritanceMode: isInheritanceMode(candidate.inheritanceMode)
      ? candidate.inheritanceMode
      : DEFAULT_APP_SETTINGS.inheritanceMode,
    language: isAppLanguage(candidate.language)
      ? candidate.language
      : DEFAULT_APP_SETTINGS.language,
    ...(isAppLanguage(candidate.mnemonicLanguage) ? { mnemonicLanguage: candidate.mnemonicLanguage } : {}),
    theme: isAppTheme(candidate.theme)
      ? candidate.theme
      : DEFAULT_APP_SETTINGS.theme,
    majorSystemEnabled: typeof candidate.majorSystemEnabled === "boolean"
      ? candidate.majorSystemEnabled
      : DEFAULT_APP_SETTINGS.majorSystemEnabled,
    majorSystemLanguage,
    majorSystemSecondaryLanguage,
  };
}

export async function loadAppSettings(): Promise<AppSettings> {
  try {
    const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);

    if (stored === null) {
      return { ...DEFAULT_APP_SETTINGS };
    }

    return normalizeSettings(JSON.parse(stored) as unknown);
  } catch (error) {
    console.warn("Einstellungen konnten nicht geladen werden:", error);
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(
    SETTINGS_STORAGE_KEY,
    JSON.stringify(normalizeSettings(settings))
  );
}
