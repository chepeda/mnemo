/** Mnemo-Farbpaletten. Die Klassik-Palette entspricht dem bisherigen Layout. */
import type { AppTheme } from "../types/settings";

export type ThemePalette = {
  id: AppTheme;
  background: string;
  panel: string;
  card: string;
  mutedSurface: string;
  text: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  action: string;
  actionPressed: string;
  secondaryAction: string;
  actionText: string;
  accent: string;
  danger: string;
  success: string;
  scrollbarTrack: string;
  scrollbarThumb: string;
  scrollbarThumbHover: string;
};

export const THEME_PALETTES: Record<AppTheme, ThemePalette> = {
  classic: {
    id: "classic", background: "#F4F4F4", panel: "#F9F9F9",
    card: "#FFFFFF", mutedSurface: "#E8E8E8", text: "#242424",
    textMuted: "#737373", border: "#DDDDDD", borderStrong: "#B8B8B8",
    action: "#272727", actionPressed: "#444444", secondaryAction: "#969696",
    actionText: "#FFFFFF", accent: "#272727", danger: "#B91C1C", success: "#21834C",
    scrollbarTrack: "#E8E8E8", scrollbarThumb: "#969696", scrollbarThumbHover: "#767676",
  },
  classicInverted: {
    id: "classicInverted", background: "#181818", panel: "#202020",
    card: "#282828", mutedSurface: "#363636", text: "#F9F9F9",
    textMuted: "#C7C7C7", border: "#494949", borderStrong: "#787878",
    action: "#474747", actionPressed: "#555555", secondaryAction: "#505050",
    actionText: "#FFFFFF", accent: "#E0E0E0", danger: "#FFA8A8", success: "#77D69B",
    scrollbarTrack: "#242424", scrollbarThumb: "#858585", scrollbarThumbHover: "#A0A0A0",
  },
  nightBlue: {
    id: "nightBlue", background: "#151A34", panel: "#1A2340",
    card: "#222E50", mutedSurface: "#2A3A62", text: "#F8F9FF",
    textMuted: "#BFCAE6", border: "#43557C", borderStrong: "#6D84BA",
    action: "#3956AC", actionPressed: "#526CC1", secondaryAction: "#304773",
    actionText: "#FFFFFF", accent: "#88AAFF", danger: "#FF9B9B", success: "#77D69B",
    scrollbarTrack: "#1D2545", scrollbarThumb: "#6077B5", scrollbarThumbHover: "#7F94CC",
  },
  warmBeige: {
    id: "warmBeige", background: "#E4C3B1", panel: "#F0D8CA",
    card: "#F7E8DF", mutedSurface: "#ECD0C0", text: "#241915",
    textMuted: "#6C5147", border: "#C79D8A", borderStrong: "#A77462",
    action: "#B95035", actionPressed: "#9E412B", secondaryAction: "#D9896A",
    actionText: "#FFFFFF", accent: "#D27354", danger: "#A93422", success: "#247443",
    scrollbarTrack: "#D9B5A2", scrollbarThumb: "#A86B55", scrollbarThumbHover: "#915642",
  },
};

const isDark = (color: string): boolean => {
  const normalized = color.toLowerCase();
  if (normalized === "white") return false;
  if (normalized === "black") return true;
  if (!/^#[\da-f]{3}(?:[\da-f]{3})?$/.test(normalized)) return false;
  const value = normalized.length === 4
    ? normalized.slice(1).split("").map(x => parseInt(x + x, 16))
    : [1, 3, 5].map(i => parseInt(normalized.slice(i, i + 2), 16));
  return (value[0] * 0.2126 + value[1] * 0.7152 + value[2] * 0.0722) < 125;
};

function rgbLuminance(color: string): number | null {
  const normalized = color.toLowerCase();
  if (normalized === "white") return 255;
  if (normalized === "black") return 0;
  if (!/^#[\da-f]{3}(?:[\da-f]{3})?$/.test(normalized)) return null;
  const rgb = normalized.length === 4
    ? normalized.slice(1).split("").map(x => parseInt(x + x, 16))
    : [1, 3, 5].map(i => parseInt(normalized.slice(i, i + 2), 16));
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

/** Wandelt nur vorhandene Farbwerte in passende semantische Farben um.
 * Nicht-Farb-Eigenschaften, Größen und die alte Classic-Darstellung bleiben erhalten.
 */
export function themeExistingColor(
  original: string, property: string, styleName: string, palette: ThemePalette
): string {
  if (palette.id === "classic" || original === "transparent" || /^rgba?\(/i.test(original)) return original;
  const lum = rgbLuminance(original);
  if (lum === null) return original;
  const n = styleName.toLowerCase();

  if (property === "color" || property === "tintColor" || property === "textDecorationColor") {
    if (lum > 227) return palette.actionText; // alte weiße Button-Schrift bleibt weiß
    if (/error|danger|warning/.test(n) && lum < 155) return palette.danger;
    return lum > 105 ? palette.textMuted : palette.text;
  }
  if (property === "backgroundColor") {
    const val = original.toLowerCase();
    if (["#f4f4f4", "#f3f3f3", "#f5f5f5"].includes(val) && /^(safearea|scroll|shell|main|container|header|content)$/.test(n)) {
      return palette.background;
    }
    if (val === "#f4f4f4") return palette.background;
    if (lum < 100) return palette.action;
    if (lum < 190) return palette.secondaryAction;
    if (lum < 236) return palette.mutedSurface;
    if (val === "#ffffff" || val === "#fff" || val === "white") return palette.card;
    return palette.panel;
  }
  if (property.toLowerCase().includes("border") || property === "shadowColor") {
    return isDark(original) ? palette.borderStrong : palette.border;
  }
  return original;
}
