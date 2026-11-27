/**
 * Mnemo Typografiesystem (Vor-C).
 * Größen sind React-Native-Schriftpunkte (auf Web i.d.R. CSS-Pixel).
 * Die Schriftdateien kommen über @expo-google-fonts-Pakete, nicht aus diesem Projektpaket.
 * Zentrale Schriftstile: bei einer späteren Designanpassung nur hier ändern.
 */
import { StyleSheet } from "react-native";

export const FONT_FACES = {
  regular: "Figtree_400Regular",
  medium: "Figtree_500Medium",
  semibold: "Figtree_600SemiBold",
  bold: "Figtree_700Bold",
  serif: "SourceSerif4_600SemiBold",
  serifItalic: "SourceSerif4_600SemiBold_Italic",
  mono: "JetBrainsMono_400Regular",
  monoSemibold: "JetBrainsMono_600SemiBold",
} as const;

export const typography = StyleSheet.create({
  brand: { fontFamily: FONT_FACES.serif, fontSize: 26, lineHeight: 35 },
  display: { fontFamily: FONT_FACES.serif, fontSize: 34, lineHeight: 43 },
  pageTitle: { fontFamily: FONT_FACES.bold, fontSize: 24, lineHeight: 32 },
  listTitle: { fontFamily: FONT_FACES.serif, fontSize: 28, lineHeight: 38 },
  sectionTitle: { fontFamily: FONT_FACES.semibold, fontSize: 19, lineHeight: 27 },
  subheading: { fontFamily: FONT_FACES.semibold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: FONT_FACES.regular, fontSize: 16, lineHeight: 24 },
  bodyMedium: { fontFamily: FONT_FACES.medium, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: FONT_FACES.semibold, fontSize: 16, lineHeight: 24 },
  category: { fontFamily: FONT_FACES.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: FONT_FACES.medium, fontSize: 14, lineHeight: 21 },
  labelStrong: { fontFamily: FONT_FACES.semibold, fontSize: 14, lineHeight: 21 },
  caption: { fontFamily: FONT_FACES.regular, fontSize: 13, lineHeight: 19 },
  captionStrong: { fontFamily: FONT_FACES.semibold, fontSize: 13, lineHeight: 19 },
  overline: { fontFamily: FONT_FACES.bold, fontSize: 11, lineHeight: 16 },
  tiny: { fontFamily: FONT_FACES.medium, fontSize: 12, lineHeight: 18 },
  button: { fontFamily: FONT_FACES.semibold, fontSize: 14, lineHeight: 21 },
  input: { fontFamily: FONT_FACES.regular, fontSize: 16, lineHeight: 24 },
  mono: { fontFamily: FONT_FACES.mono, fontSize: 14, lineHeight: 22 },
  monoLarge: { fontFamily: FONT_FACES.monoSemibold, fontSize: 20, lineHeight: 29 },
  // Für Mathematik/Griechisch/Hebräisch das System-Font-Fallback erhalten.
  symbolValue: { fontSize: 18, lineHeight: 27, fontWeight: "600" },
  symbolLarge: { fontSize: 23, lineHeight: 31, fontWeight: "600" },
});
