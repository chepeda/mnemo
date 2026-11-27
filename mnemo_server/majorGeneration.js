/** Independent, strict request and candidate validation for MJ dictionary suggestions. */
import { readFileSync } from "node:fs";

// Curated concrete nouns and phonetic sequences, bundled with the server.
// No network access or OpenAI call is needed for a dictionary hit.
const BASE_MAJOR_LEXICON = JSON.parse(readFileSync(new URL("./majorLexiconData.json", import.meta.url), "utf8"));
const EXTRA_MAJOR_LEXICON = JSON.parse(readFileSync(new URL("./majorLexiconExtraData.json", import.meta.url), "utf8"));
const MAJOR_LEXICON = {
  de: [...BASE_MAJOR_LEXICON.de, ...EXTRA_MAJOR_LEXICON.de],
  en: [...BASE_MAJOR_LEXICON.en, ...EXTRA_MAJOR_LEXICON.en],
};

/** An explicit per-number consonant-sound pattern makes LLM prompts less
 * ambiguous than supplying only a global 0–9 mapping. These are hints, not
 * approval of the generated words; the app still validates every candidate. */
export function majorTargetPatterns(values, request) {
  return values.map((value) => {
    const number = String(value);
    return {
      value: number,
      preferred: [...number].map((digit) => request.digits[Number(digit)]),
      fallback: request.secondaryDigits
        ? [...number].map((digit) => request.secondaryDigits[Number(digit)]) : null,
    };
  });
}

export function majorWordKey(word) {
  return String(word).trim().normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ");
}

const MAJOR_GROUP = /^[BCDFGHJKLMNPQRSTVWXYZẞ]+$/u;
// Block obviously non-visual letter names / syllables. This is intentionally
// conservative; a complete lexical check needs an actual dictionary.
const POOR_WORDS = new Set(["em", "en", "ess", "ell", "eff", "ef"]);
// Very short words usually refer to letters or syllables. Preserve known
// concrete short nouns (e.g. German "Po") rather than setting a length floor.
const SHORT_NOUNS = {
  de: new Set(["po", "ei", "öl"]),
  en: new Set(["ox"]),
};

export function parseMajorGenerationRequest(body) {
  if (!body || typeof body !== "object") throw new Error("Invalid MJ request");
  const { start, values, language, digits, excludedSymbols } = body;
  if (!Number.isInteger(start) || start < 0 || start > 900 || start % 100 !== 0) {
    throw new Error("start must be 0, 100, ..., 900");
  }
  if (language !== "de" && language !== "en") throw new Error("Unsupported MJ language");
  if (!Array.isArray(values) || values.length < 1 || values.length > 100 ||
    new Set(values).size !== values.length ||
    values.some((v) => !Number.isInteger(v) || v < start || v >= start + 100)) {
    throw new Error("values must contain 1–100 unique numbers within the block");
  }
  if (!Array.isArray(digits) || digits.length !== 10) throw new Error("Invalid MJ assignments");
  const seen = new Set();
  for (const row of digits) {
    if (!Array.isArray(row) || row.length < 1 || row.length > 24) throw new Error("Invalid MJ digit row");
    for (const raw of row) {
      if (typeof raw !== "string") throw new Error("Invalid MJ sound");
      const sound = raw.trim().normalize("NFC").replace(/ß/g, "ẞ").toUpperCase();
      if (!MAJOR_GROUP.test(sound) || sound.length > 8 || seen.has(sound)) throw new Error("Invalid or duplicated MJ sound");
      seen.add(sound);
    }
  }
  if (!Array.isArray(excludedSymbols) || excludedSymbols.length > 30000 ||
    excludedSymbols.some((s) => typeof s !== "string" || s.length > 120)) {
    throw new Error("Invalid excluded symbols");
  }
  // An optional second profile is used for multilingual fallback candidates.
  // Validate it exactly as strictly as the primary, without recursion loops.
  let secondaryLanguage = null;
  let secondaryDigits = null;
  if (body.secondaryLanguage !== undefined || body.secondaryDigits !== undefined) {
    if ((body.secondaryLanguage !== "de" && body.secondaryLanguage !== "en") ||
      body.secondaryLanguage === language || !Array.isArray(body.secondaryDigits)) {
      throw new Error("Invalid secondary MJ profile");
    }
    const secondary = parseMajorGenerationRequest({ start, values,
      language: body.secondaryLanguage, digits: body.secondaryDigits, excludedSymbols });
    secondaryLanguage = secondary.language;
    secondaryDigits = secondary.digits;
  }
  return { start, values, language, digits, excludedSymbols, secondaryLanguage, secondaryDigits };
}

export function validMajorSuggestion(value, symbol, requested, forbidden, language = "de") {
  if (!requested.has(String(value)) || typeof symbol !== "string") return false;
  const trimmed = symbol.trim();
  if (!/^[a-zäöüß]+$/iu.test(trimmed) || trimmed.length > 48) return false;
  const key = majorWordKey(trimmed);
  if (POOR_WORDS.has(key)) return false;
  if ([...key].length <= 2 && !SHORT_NOUNS[language]?.has(key)) return false;
  return !forbidden.has(key);
}

/**
 * M7.4: Local dictionary suggestions; no external fallback.
 * Sounds are stored independently of user assignments; they are remapped
 * afresh for each request, never cached to a particular digit profile.
 * The pool is curated for picturable nouns, but German transcriptions outside
 * the small manually reviewed subset are estimates, not certified IPA.
 */
export function findMajorDictionarySuggestions(request, forbidden) {
  const digitsBySound = new Map();
  request.digits.forEach((sounds, digit) => sounds.forEach((sound) => {
    digitsBySound.set(sound.trim().normalize("NFC").replace(/ß/g, "ẞ").toUpperCase(), String(digit));
  }));
  const candidates = new Map(request.values.map((value) => [String(value), []]));
  for (const [word, sounds, reviewed] of MAJOR_LEXICON[request.language]) {
    const normalized = majorWordKey(word);
    if (forbidden.has(normalized) || POOR_WORDS.has(normalized)) continue;
    if ([...normalized].length <= 2 && !SHORT_NOUNS[request.language]?.has(normalized)) continue;
    const encoded = sounds.map((sound) => digitsBySound.get(sound));
    if (encoded.some((digit) => digit === undefined)) continue;
    const code = encoded.join("");
    for (const [target, pool] of candidates) {
      const exact = code === target;
      const prefix = target.length === 3 && code.length > 3 && code.startsWith(target);
      if (exact || prefix) {
        pool.push({ value: target, symbol: word, priority: exact ? 1 : 2,
          reviewed: Boolean(reviewed) });
      }
    }
  }
  const items = [];
  const remaining = [];
  for (const [target, pool] of candidates) {
    pool.sort((a, b) => a.priority - b.priority || Number(b.reviewed) - Number(a.reviewed)
      || a.symbol.length - b.symbol.length || a.symbol.localeCompare(b.symbol));
    const choice = pool.find((item) => !forbidden.has(majorWordKey(item.symbol)));
    if (!choice) { remaining.push(Number(target)); continue; }
    forbidden.add(majorWordKey(choice.symbol));
    items.push({ value: target, symbol: choice.symbol, source: "dictionary" });
  }
  return { items, remaining };
}


/** M7.5: Return several dictionary options per value instead of selecting a
 * single candidate before the app has checked its phonetic validity.
 * Recompute sound-digit mappings for every user's editable MJ assignment.
 * The caller owns its forbidden set; candidates are NOT consumed here.
 */
export function findMajorDictionaryCandidatePools(request, forbidden, perValue = 4) {
  const digitBySound = new Map();
  request.digits.forEach((sounds, digit) => sounds.forEach((sound) =>
    digitBySound.set(sound.trim().normalize("NFC").replace(/ß/g, "ẞ").toUpperCase(), String(digit))));
  const targets = request.values.map(String);
  const pools = new Map(targets.map((target) => [target, []]));
  for (const [word, sounds, reviewed] of MAJOR_LEXICON[request.language]) {
    const key = majorWordKey(word);
    if (forbidden.has(key) || POOR_WORDS.has(key) ||
        ([...key].length <= 2 && !SHORT_NOUNS[request.language]?.has(key))) continue;
    const digits = sounds.map((sound) => digitBySound.get(sound));
    if (digits.some((digit) => digit === undefined)) continue;
    const code = digits.join("");
    // Prefix matching is permitted ONLY for three-digit targets.
    const target = code.length === 3 ? code : code.length > 3 ? code.slice(0, 3) : code;
    const pool = pools.get(target);
    if (!pool || (code.length !== target.length && target.length !== 3)) continue;
    pool.push({ value: target, symbol: word, language: request.language,
      source: "dictionary", priority: code === target ? 1 : 2,
      reviewed: Boolean(reviewed) });
  }
  const items = [];
  const missing = [];
  for (const [target, pool] of pools) {
    pool.sort((a, b) => a.priority - b.priority || Number(b.reviewed) - Number(a.reviewed) ||
      a.symbol.length - b.symbol.length || a.symbol.localeCompare(b.symbol));
    items.push(...pool.slice(0, perValue).map(({ priority, reviewed, ...candidate }) => candidate));
    if (!pool.length) missing.push(Number(target));
  }
  return { items, missing };
}
