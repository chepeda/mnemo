import type { AppLanguage } from "../types/settings";
import type { ListSubtype } from "../types/lists";

/** Nur Anzeige. Die gespeicherte name-Eigenschaft wird nicht uebersetzt. */
const AUTOMATIC_NAMES: Record<ListSubtype, Record<AppLanguage, string>> = {
  "zeroToHundred": {
    "de": "Zahlen · 0–100",
    "en": "Numbers · 0–100"
  },
  "thousands": {
    "de": "Zahlen · 1.000–20.000",
    "en": "Numbers · 1,000–20,000"
  },
  "latinUppercase": {
    "de": "Buchstaben · Latein · Großbuchstaben",
    "en": "Letters · Latin · Uppercase"
  },
  "latinLowercase": {
    "de": "Buchstaben · Latein · Kleinbuchstaben",
    "en": "Letters · Latin · Lowercase"
  },
  "greekUppercase": {
    "de": "Buchstaben · Griechisch · Großbuchstaben",
    "en": "Letters · Greek · Uppercase"
  },
  "greekLowercase": {
    "de": "Buchstaben · Griechisch · Kleinbuchstaben",
    "en": "Letters · Greek · Lowercase"
  },
  "hebrew": {
    "de": "Buchstaben · Hebräisch",
    "en": "Letters · Hebrew"
  },
  hiragana: { de: "Buchstaben · Japanisch · Hiragana", en: "Letters · Japanese · Hiragana" },
  katakana: { de: "Buchstaben · Japanisch · Katakana", en: "Letters · Japanese · Katakana" },
  "specialCharacters": {
    "de": "Sonderzeichen",
    "en": "Special Characters"
  },
  "mathematicalSymbols": {
    "de": "Wissenschaft · Mathematik",
    "en": "Science · Mathematics"
  },
  "physicalSymbols": {
    "de": "Wissenschaft · Physik",
    "en": "Science · Physics"
  },
  "chemicalSymbols": {
    "de": "Wissenschaft · Chemie",
    "en": "Science · Chemistry"
  },
  "itSymbols": {
    "de": "Wissenschaft · IT · Operatoren",
    "en": "Science · IT · Operators"
  },
  "codingSyntax": {
    "de": "Wissenschaft · IT · Coding-Syntax",
    "en": "Science · IT · Coding syntax"
  },
  "bashCommands": {
    "de": "Wissenschaft · IT · Shells · Bash · Bash allgemein",
    "en": "Science · IT · Shells · Bash · General Bash"
  },
  "gitBashCommands": {
    "de": "Wissenschaft · IT · Shells · Bash · Git Bash",
    "en": "Science · IT · Shells · Bash · Git Bash"
  },
  "pythonFunctions": {
    "de": "Wissenschaft · IT · Programmiersprachen · Python · Built-in Funktionen",
    "en": "Science · IT · Programming languages · Python · Built-in functions"
  }
};

export function getAutomaticListName(
  subtype: ListSubtype,
  language: AppLanguage = "de"
): string {
  return AUTOMATIC_NAMES[subtype][language];
}

/**
 * Nur bekannte automatische Namen werden fuer die Ansicht lokalisiert.
 * Eigene Namen bleiben unveraendert, inklusive Gross-/Kleinschreibung.
 */
export function getLocalizedListName(
  storedName: string,
  subtype: ListSubtype,
  language: AppLanguage
): string {
  if (subtype === "specialCharacters" && ["Buchstaben · Sonderzeichen", "Letters · Special Characters"].includes(storedName)) {
    return AUTOMATIC_NAMES.specialCharacters[language];
  }
  const names = AUTOMATIC_NAMES[subtype];
  if (!names) return storedName;
  return storedName === names.de || storedName === names.en
    ? names[language]
    : storedName;
}

/** Fuer Stellen, die nur den Namen, nicht den Subtyp besitzen. */
export function localizeKnownAutomaticName(
  name: string,
  language: AppLanguage
): string {
  if (["Buchstaben · Sonderzeichen", "Letters · Special Characters"].includes(name)) return AUTOMATIC_NAMES.specialCharacters[language];
  for (const subtype of Object.keys(AUTOMATIC_NAMES) as ListSubtype[]) {
    const names = AUTOMATIC_NAMES[subtype];
    if (name === names.de || name === names.en) return names[language];
  }
  return name;
}
