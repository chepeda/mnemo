import { useCallback } from "react";

import { useAppSettings } from "../context/AppSettingsContext";
import { translate, type TranslationKey, type TranslationParams } from "./translations";

/**
 * Nutzt die in A2 gespeicherte Sprache. Wenn sie in B2 geändert wird,
 * aktualisieren sich Komponenten, die diesen Hook benutzen, automatisch.
 * Der Hook darf nur innerhalb des AppSettingsProvider genutzt werden.
 */
export function useI18n() {
  const { settings, isLoaded } = useAppSettings();
  const language = settings.language;

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) =>
      translate(language, key, params),
    [language]
  );

  return { t, language, isLoaded };
}
