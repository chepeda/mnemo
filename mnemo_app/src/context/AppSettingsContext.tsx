import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  saveAppSettings,
} from "../services/settingsStorage";
import type { AppSettings } from "../types/settings";
import { ThemeScrollbarSync } from "../theme/ThemeScrollbarSync";

type AppSettingsContextValue = {
  settings: AppSettings;
  isLoaded: boolean;
  updateSettings: (changes: Partial<AppSettings>) => void;
};

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({ children }: PropsWithChildren) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    void loadAppSettings().then((storedSettings) => {
      if (!active) return;
      setSettings(storedSettings);
      setIsLoaded(true);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    // In Reihenfolge speichern, auch bei schnellen Änderungen.
    saveQueue.current = saveQueue.current
      .then(() => saveAppSettings(settings))
      .catch((error) => {
        console.warn("Einstellungen konnten nicht gespeichert werden:", error);
      });
  }, [isLoaded, settings]);

  const updateSettings = useCallback(
    (changes: Partial<AppSettings>) => {
      if (!isLoaded) return;
      setSettings((current) => ({ ...current, ...changes }));
    },
    [isLoaded]
  );

  return (
    <AppSettingsContext.Provider value={{ settings, isLoaded, updateSettings }}>
      <ThemeScrollbarSync theme={settings.theme} />
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsContextValue {
  const context = useContext(AppSettingsContext);

  if (context === null) {
    throw new Error("useAppSettings muss innerhalb von AppSettingsProvider verwendet werden.");
  }

  return context;
}
