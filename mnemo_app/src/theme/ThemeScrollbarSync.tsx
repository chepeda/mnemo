import { useEffect } from "react";
import { Platform } from "react-native";

import type { AppTheme } from "../types/settings";
import { THEME_PALETTES } from "./palette";

const STYLE_ID = "mnemo-theme-scrollbars";

// React Native Web erstellt die tatsaechlichen Scroll-Container als DOM-Elemente.
// Deshalb koennen die Scrollleisten (Editor, Drawer, Einstellungen, Dialoge)
// zentral per CSS angepasst werden. Auf iOS/Android bleibt die Systemleiste.
const SCROLLBAR_STYLES = `
  *::-webkit-scrollbar {
    width: 10px;
    height: 10px;
  }
  *::-webkit-scrollbar-track {
    background: var(--mnemo-scrollbar-track);
    border-radius: 999px;
  }
  *::-webkit-scrollbar-thumb {
    background: var(--mnemo-scrollbar-thumb);
    border: 2px solid var(--mnemo-scrollbar-track);
    border-radius: 999px;
  }
  *::-webkit-scrollbar-thumb:hover {
    background: var(--mnemo-scrollbar-thumb-hover);
  }
  *::-webkit-scrollbar-corner {
    background: var(--mnemo-scrollbar-track);
  }
  /* Firefox nutzt scrollbar-color statt der WebKit-Pseudoelemente. */
  @supports (-moz-appearance: none) {
    * {
      scrollbar-color: var(--mnemo-scrollbar-thumb) var(--mnemo-scrollbar-track);
      scrollbar-width: thin;
    }
  }
`;

/** Synchronisiert Web-Scrollleisten mit der bereits gespeicherten Designauswahl.
 * Das Element wird einmal vom AppSettingsProvider eingebunden.
 */
export function ThemeScrollbarSync({ theme }: { theme: AppTheme }) {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;

    // CSS einmalig registrieren; spaetere Designwechsel aendern nur Variablen.
    if (!document.getElementById(STYLE_ID)) {
      const styleElement = document.createElement("style");
      styleElement.id = STYLE_ID;
      styleElement.textContent = SCROLLBAR_STYLES;
      document.head.appendChild(styleElement);
    }

    const palette = THEME_PALETTES[theme];
    const root = document.documentElement;
    root.style.setProperty("--mnemo-scrollbar-track", palette.scrollbarTrack);
    root.style.setProperty("--mnemo-scrollbar-thumb", palette.scrollbarThumb);
    root.style.setProperty("--mnemo-scrollbar-thumb-hover", palette.scrollbarThumbHover);
  }, [theme]);

  return null;
}
