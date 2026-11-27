import { useMemo } from "react";
import { StyleSheet } from "react-native";
import type { ImageStyle, TextStyle, ViewStyle } from "react-native";
import { useAppSettings } from "../context/AppSettingsContext";
import { THEME_PALETTES, themeExistingColor } from "./palette";

const COLOR_KEYS = new Set([
  "color", "backgroundColor", "borderColor", "borderTopColor", "borderBottomColor",
  "borderLeftColor", "borderRightColor", "tintColor", "textDecorationColor", "shadowColor",
]);

export function useThemePalette() {
  const { settings } = useAppSettings();
  return THEME_PALETTES[settings.theme];
}

/** Wendet das gewählte Farbschema auf bestehende RN-Styles an.
 * Originalstile werden niemals mutiert; Classic verwendet sie unverändert.
 */
export function useThemedStyles<T extends Record<string, ViewStyle | TextStyle | ImageStyle>>(base: T): T {
  const palette = useThemePalette();
  return useMemo(() => {
    if (palette.id === "classic") return base;
    const next: Record<string, ViewStyle | TextStyle | ImageStyle> = {};
    for (const [styleName, entry] of Object.entries(base)) {
      const flat = StyleSheet.flatten(entry) as Record<string, unknown>;
      const mapped = { ...flat };
      for (const [property, value] of Object.entries(flat)) {
        if (COLOR_KEYS.has(property) && typeof value === "string") {
          mapped[property] = themeExistingColor(value, property, styleName, palette);
        }
      }
      // Viele ältere Text-Stile haben keine explizite Textfarbe, weil der
      // Systemstandard schwarz war. Im blauen Design muss das weiß werden.
      if (!("color" in mapped) && ["fontSize", "fontFamily", "fontWeight", "lineHeight", "textAlign", "letterSpacing"].some(k => k in flat)) {
        mapped.color = palette.text;
      }
      next[styleName] = mapped as ViewStyle | TextStyle | ImageStyle;
    }
    return next as T;
  }, [base, palette]);
}
