/**
 * M5 — Lautorientierte Major-Kodierung für Deutsch und Englisch.
 *
 * WICHTIG: Aus der Schreibweise eines beliebigen Wortes lässt sich die
 * Aussprache nicht fehlerfrei ermitteln (besonders im Englischen).
 * "verified" gilt daher nur für hinterlegte, manuell überprüfte Lautfolgen.
 * Alle anderen Ergebnisse sind Vorschläge und bedürfen einer Ausspracheprüfung.
 *
 * Die Lautnamen entsprechen den vom Benutzer editierbaren Gruppen aus M4.
 * Deutsche Major-Konventionen (etwa Z = 0) sind bewusst beibehalten; es
 * handelt sich nicht um einen vollwertigen IPA-Transkriptor.
 */
import type { MajorSystemLanguage } from "../types/settings";
import type { MajorAssignmentDigits } from "../services/majorAssignmentStorage";
import lexiconData from "../data/majorLexiconData.js";
import extraLexiconData from "../data/majorLexiconExtraData.js";

export type MajorSoundSource = "reviewed" | "dictionary" | "spellingEstimate";
export type MajorEncodingStatus = "verified" | "needsReview" | "invalid";

export type MajorEncoding = {
  word: string;
  code: string;
  sounds: string[];
  source: MajorSoundSource;
  status: MajorEncodingStatus;
  issues: string[];
};

export type MajorCandidateValidation = MajorEncoding & {
  target: string;
  match: "exact" | "prefix" | "none";
  /** Ein Treffer wird erst mit bestätigter Aussprache automatisch gültig. */
  decision: "accepted" | "review" | "rejected";
  priority: 1 | 2 | null;
};

// Die Listen enthalten nur die relevanten Konsonantenlaute in Hörreihenfolge.
// Vokale, /h/ und im Englischen /w/, /j/ werden nicht gezählt.
// Diese kleine verifizierte Basis lässt sich in M6 durch ein Aussprachelexikon
// erweitern, ohne den Validator oder gespeicherte Zuweisungen zu ändern.
const REVIEWED_SOUNDS: Record<MajorSystemLanguage, Record<string, readonly string[]>> = {
  de: {
    po: ["P"], papa: ["P", "P"], puppe: ["P", "P"],
    pappe: ["P", "P"], suppe: ["S", "P"],
    kamin: ["K", "M", "N"], kaminofen: ["K", "M", "N", "F", "N"],
    mappe: ["M", "P"], lippe: ["L", "P"], kamm: ["K", "M"],
    kanne: ["K", "N"], tasse: ["T", "S"],
    henne: ["N"], heim: ["M"], nonne: ["N", "N"],
    haus: ["S"], tee: ["T"], reh: ["R"], allee: ["L"],
    schuh: ["SCH"], kuh: ["K"], fee: ["F"], tüte: ["T", "T"],
  },
  en: {
    papa: ["P", "P"], puppy: ["P", "P"],
    phone: ["F", "N"], shoe: ["SH"], knight: ["N", "T"],
    knee: ["N"], night: ["N", "T"],
    muddy: ["M", "D"], midday: ["M", "D", "D"],
  },
};

/**
 * Known letter names / syllables and non-visual words that an LLM may
 * incorrectly propose as a mnemonic. This is a safety net, not a full
 * German/English dictionary or a substitute for manual word review.
 */
const POOR_MNEMONIC_WORDS = new Set([
  "em", "en", "ess", "ell", "eff", "ef",
]);

export function isPoorMajorMnemonic(word: string): boolean {
  return POOR_MNEMONIC_WORDS.has(word.trim().normalize("NFC").toLocaleLowerCase());
}

/** Verified examples only; suggestions are recalculated with the user's
 * current editable phonetic mapping before being considered. */
export function reviewedMajorFallbacks(
  target: number,
  language: MajorSystemLanguage,
  digits: MajorAssignmentDigits,
): string[] {
  return Object.keys(REVIEWED_SOUNDS[language]).filter((word) => {
    if (isPoorMajorMnemonic(word)) return false;
    const result = validateMajorCandidate(word, target, language, digits);
    return result.decision === "accepted";
  });
}


/** Curated MJ nouns with dictionary/estimated phonemes. Independently of the
 * editable numeric assignments, a word keeps the same pronunciation sequence.
 * Unreviewed entries remain marked for review; they are not claimed as proven. */
type LexiconRow = [string, string[], boolean];
const BASE_MAJOR_LEXICON = lexiconData as unknown as Record<MajorSystemLanguage, LexiconRow[]>;
const EXTRA_MAJOR_LEXICON = extraLexiconData as unknown as Record<MajorSystemLanguage, LexiconRow[]>;
const MAJOR_LEXICON: Record<MajorSystemLanguage, LexiconRow[]> = {
  de: [...BASE_MAJOR_LEXICON.de, ...EXTRA_MAJOR_LEXICON.de],
  en: [...BASE_MAJOR_LEXICON.en, ...EXTRA_MAJOR_LEXICON.en],
};
const LEXICON_LOOKUP: Record<MajorSystemLanguage, Map<string, LexiconRow>> = {
  de: new Map(MAJOR_LEXICON.de.map((row) => [row[0].toLocaleLowerCase("de-DE"), row])),
  en: new Map(MAJOR_LEXICON.en.map((row) => [row[0].toLocaleLowerCase("en-US"), row])),
};

function canonical(token: string): string {
  return token.normalize("NFC").replace(/ß/g, "ẞ").toUpperCase();
}

function normalizeWord(word: string, language: MajorSystemLanguage): string {
  return word.trim().normalize("NFC").toLocaleLowerCase(language === "de" ? "de-DE" : "en-US");
}

/** Prefer literal M4 assignments, then common pronunciation-based spelling aliases. */
function soundDigitMap(digits: MajorAssignmentDigits): Map<string, string> {
  const map = new Map<string, string>();
  digits.forEach((group, digit) => group.forEach((sound) => map.set(canonical(sound), String(digit))));
  return map;
}

function phoneticAlias(token: string, language: MajorSystemLanguage): string {
  const aliases: Record<string, string> = {
    PH: "F", TH: "T", NG: "N", TCH: "CH", DGE: "J",
    // C, Q and X are handled contextually in estimateSounds.
  };
  if (language === "de" && token === "SCH") return "SCH";
  return aliases[token] ?? token;
}

function estimateSounds(word: string, language: MajorSystemLanguage, assigned: Map<string, string>): { sounds: string[]; issues: string[] } {
  const upper = canonical(word);
  const sounds: string[] = [];
  const issues: string[] = ["pronunciation_not_confirmed"];
  const addIssue = (issue: string) => { if (!issues.includes(issue)) issues.push(issue); };
  const vowels = language === "de" ? "AEIOUÄÖÜ" : "AEIOUY";
  const neutral = language === "de" ? "H" : "HWY";
  // Known multisymbol graphemes are indivisible sound units, not separate letters.
  // M4 may additionally define its own multiletter groups.
  const units = new Set(["SCH", "TCH", "DGE", "SH", "CH", "CK", "PH", "TH", "NG", "QU"]);
  for (const token of assigned.keys()) if (token.length > 1) units.add(token);
  const ordered = [...units].sort((a, b) => b.length - a.length || a.localeCompare(b));

  for (let i = 0; i < upper.length;) {
    const char = upper[i];
    if ((vowels.includes(char) || neutral.includes(char)) && !assigned.has(char)) { i++; continue; }

    // Ein doppelter Konsonant innerhalb eines Wortes beschreibt normalerweise
    // nur einen Laut (Puppe, Bett, muddy); zusammengesetzte Wörter sind Ausnahmen.
    if (i + 1 < upper.length && upper[i + 1] === char && /[BCDFGHJKLMNPQRSTVWXYZẞ]/u.test(char)) {
      sounds.push(char);
      if (language === "en") addIssue("double_consonant_may_span_morphemes");
      i += 2;
      continue;
    }

    const unit = ordered.find((candidate) => upper.startsWith(candidate, i));
    if (unit) {
      if (unit === "QU") {
        if (assigned.has("QU")) sounds.push("QU");
        else if (language === "de") sounds.push("K", "V");
        else sounds.push("K");
      } else if (assigned.has(unit)) {
        sounds.push(unit);
      } else {
        sounds.push(phoneticAlias(unit, language));
      }
      if (unit === "CH" || unit === "DGE") addIssue("context_dependent_grapheme");
      i += unit.length;
      continue;
    }

    if (char === "C") {
      sounds.push(language === "en" && /[EIY]/.test(upper[i + 1] ?? "") ? "S" : "K");
      addIssue("context_dependent_grapheme");
    } else if (char === "Q") {
      sounds.push("K");
      addIssue("context_dependent_grapheme");
    } else if (char === "X") {
      sounds.push("K", "S");
      addIssue("context_dependent_grapheme");
    } else if (char === "G" && language === "en" && /[EIY]/.test(upper[i + 1] ?? "")) {
      sounds.push("G");
      addIssue("context_dependent_grapheme");
    } else if (char === "Y" && language === "de") {
      addIssue("context_dependent_grapheme");
    } else {
      sounds.push(char);
    }
    i++;
  }
  return { sounds, issues };
}

/**
 * Der Code wird immer anhand der AKTUELLEN M4-Zuweisung berechnet.
 * Unbekannte Laute sind ein Fehler und werden niemals stillschweigend ignoriert.
 */
export function encodeMajorWord(
  rawWord: string,
  language: MajorSystemLanguage,
  digits: MajorAssignmentDigits,
): MajorEncoding {
  const word = normalizeWord(rawWord, language);
  if (!/^[a-zäöüß]+$/iu.test(word)) {
    return { word, code: "", sounds: [], source: "spellingEstimate", status: "invalid", issues: ["invalid_word"] };
  }
  if (isPoorMajorMnemonic(word)) {
    return { word, code: "", sounds: [], source: "spellingEstimate", status: "invalid", issues: ["not_visual_mnemonic"] };
  }
  const map = soundDigitMap(digits);
  const reviewed = REVIEWED_SOUNDS[language][word];
  const entry = LEXICON_LOOKUP[language].get(word);
  const source: MajorSoundSource = reviewed ? "reviewed"
    : entry ? "dictionary" : "spellingEstimate";
  const result = reviewed
    ? { sounds: [...reviewed], issues: [] as string[] }
    : entry ? { sounds: [...entry[1]], issues: ["pronunciation_not_confirmed"] }
    : estimateSounds(word, language, map);
  let code = "";
  for (const sound of result.sounds) {
    const digit = map.get(sound) ?? (!map.has(sound) ? map.get(phoneticAlias(sound, language)) : undefined);
    if (digit === undefined) {
      return {
        word, code, sounds: result.sounds, source, status: "invalid",
        issues: [...result.issues, `unassigned_sound:${sound}`],
      };
    }
    code += digit;
  }
  if (code.length === 0) {
    return { word, code, sounds: result.sounds, source, status: "invalid", issues: ["no_counted_sound"] };
  }
  return {
    word, code, sounds: result.sounds, source,
    status: source === "reviewed" ? "verified" : "needsReview",
    issues: result.issues,
  };
}

/**
 * 0–999, ohne führende Nullen; Priorität 2 (Präfix) NUR bei drei Ziffern.
 * Ein unbestätigter Treffer darf die M6-KI nicht automatisch als gültig speichern.
 */
export function validateMajorCandidate(
  word: string,
  target: number,
  language: MajorSystemLanguage,
  digits: MajorAssignmentDigits,
): MajorCandidateValidation {
  if (!Number.isInteger(target) || target < 0 || target > 999) throw new RangeError("Major target must be 0..999");
  const encoded = encodeMajorWord(word, language, digits);
  const expected = String(target);
  const match: MajorCandidateValidation["match"] = encoded.code === expected ? "exact"
    : expected.length === 3 && encoded.code.length > 3 && encoded.code.startsWith(expected) ? "prefix"
    : "none";
  const priority = match === "exact" ? 1 : match === "prefix" ? 2 : null;
  const decision = encoded.status === "invalid" ? "rejected"
    : encoded.status === "needsReview" ? "review"
    : match === "none" ? "rejected" : "accepted";
  return { ...encoded, target: expected, match, priority, decision };
}
