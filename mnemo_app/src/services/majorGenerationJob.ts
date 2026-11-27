/**
 * M7.2.4 – App-wide MJ generation: one block job and independent single-word jobs.
 * Jobs survive switching screens while Mnemo's JS runtime is alive, but they do
 * not survive closing or restarting the app. All writes use the MJ storage queue.
 */
import { requestMajorSuggestions, type MajorSuggestion } from "./majorApi";
import { loadMajorAssignment } from "./majorAssignmentStorage";
import {
  loadMajorList, majorNumberSymbolSet, majorSymbolConflict,
  majorWordKey, updateMajorList,
  type MajorListEntries,
} from "./majorListStorage";
import { loadStoredLists } from "./listStorage";
import type { MajorSystemLanguage } from "../types/settings";
import { reviewedMajorFallbacks, validateMajorCandidate } from "../utils/majorPhonetics";

type JobPhase = "idle" | "running" | "completed" | "cancelled" | "failed";
type JobMode = "fill" | "generate" | "regenerate" | "single";
type MajorJobInput = {
  language: MajorSystemLanguage;
  secondaryLanguage?: MajorSystemLanguage;
  start: number;
  target?: number;
  mode?: "fill" | "generate" | "regenerate";
};

export type MajorGenerationDiagnostics = {
  candidates: number;
  dictionaryCandidates: number;
  retryNumbers: number;
  savedDictionary: number;
  pronunciationReview: number;
  /** Numbers that remain unsolved after app-side validation. */
  unfilledByReason: Record<string, "noCandidate" | "phonetic" | "duplicate" | "unchanged" | "edited">;
};

export type MajorSingleJob = { language: MajorSystemLanguage; target: number };
export type MajorSingleResult = MajorSingleJob & {
  id: number;
  phase: "completed" | "cancelled" | "failed";
  savedCount?: number;
  requestedCount?: number;
  diagnostics?: MajorGenerationDiagnostics;
  error?: string;
};

/** The top-level phase and block fields describe ONLY the 100-number block.
 * activeSingles are separately tracked and may run concurrently, even while a
 * different 100-number block is generating. */
export type MajorGenerationJobState = {
  phase: JobPhase;
  language?: MajorSystemLanguage;
  start?: number;
  target?: number;
  mode?: JobMode;
  savedCount?: number;
  requestedCount?: number;
  diagnostics?: MajorGenerationDiagnostics;
  error?: string;
  activeSingles: readonly MajorSingleJob[];
  lastSingleResult?: MajorSingleResult;
  serial: number;
};

let state: MajorGenerationJobState = { phase: "idle", serial: 0, activeSingles: [] };
let blockController: AbortController | null = null;
const singleControllers = new Map<string, AbortController>();
const listeners = new Set<(next: MajorGenerationJobState) => void>();
let nextSingleResultId = 0;
const singleKey = (language: MajorSystemLanguage, target: number) => `${language}:${target}`;

export function getMajorGenerationJob(): MajorGenerationJobState { return state; }
export function subscribeMajorGenerationJob(listener: (next: MajorGenerationJobState) => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function publish(change: Partial<Omit<MajorGenerationJobState, "serial" | "activeSingles">> = {}): void {
  state = {
    ...state,
    ...change,
    activeSingles: [...singleControllers.keys()].map((key) => {
      const [language, target] = key.split(":");
      return { language: language as MajorSystemLanguage, target: Number(target) };
    }),
    serial: state.serial + 1,
  };
  for (const listener of listeners) listener(state);
}

/** Cancel the 100-number job, not any independent New requests. */
export function cancelMajorGenerationJob(): void { blockController?.abort(); }

function validInput(input: MajorJobInput): boolean {
  return input.start >= 0 && input.start <= 900 && input.start % 100 === 0 &&
    (input.target === undefined || (Number.isInteger(input.target) &&
      input.target >= input.start && input.target <= input.start + 99));
}

/** Serialize writes; never overwrite manual changes or simultaneously generated
 * entries. A candidate from another single job is checked against fresh data. */
/** A response can provide several alternatives for the SAME number.
 * Evaluate every option against the matching language profile; do not let a
 * unsuitable first dictionary word prevent a valid later candidate from being used.
 */
function selectMajorCandidates(
  requested: number[], candidates: MajorSuggestion[],
  latest: MajorListEntries, stored: MajorListEntries, mode: JobMode,
  primary: MajorSystemLanguage, primaryDigits: Awaited<ReturnType<typeof loadMajorAssignment>>,
  secondary: MajorSystemLanguage | undefined,
  secondaryDigits: Awaited<ReturnType<typeof loadMajorAssignment>> | null,
  exclusions: Set<string>,
): { next: MajorListEntries; selected: Set<string>; reasons: MajorGenerationDiagnostics["unfilledByReason"];
  savedDictionary: number; pronunciationReview: number } {
  const next: MajorListEntries = { ...latest };
  const selected = new Set<string>();
  const reasons: MajorGenerationDiagnostics["unfilledByReason"] = {};
  let savedDictionary = 0;
  let pronunciationReview = 0;
  const grouped = new Map<string, MajorSuggestion[]>();
  for (const candidate of candidates) {
    const group = grouped.get(candidate.value) ?? [];
    group.push(candidate);
    grouped.set(candidate.value, group);
  }
  for (const target of requested) {
    const key = String(target);
    // A newer manual edit or a different single job always wins.
    if (latest[key]?.symbol !== stored[key]?.symbol) { reasons[key] = "edited"; continue; }
    if (mode === "fill" && next[key]) continue;
    const options = (grouped.get(key) ?? []).map((item) => {
      const language = secondary && item.language === secondary ? secondary : primary;
      const assignment = language === secondary ? secondaryDigits : primaryDigits;
      if (!assignment) return null;
      const validation = validateMajorCandidate(item.symbol, target, language, assignment.digits);
      const priority = language === primary ? 0 : 10;
      const exact = validation.match === "exact" ? 0 : 1;
      return { item, language, assignment, validation,
        rank: priority + exact * 2 };
    }).filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => a.rank - b.rank);
    let sawPhonetic = false;
    let sawDuplicate = false;
    let sawUnchanged = false;
    for (const { item, language, assignment, validation } of options) {
      if (validation.status === "invalid" || validation.match === "none") {
        sawPhonetic = true; continue;
      }
      if (stored[key]?.symbol && majorWordKey(stored[key].symbol) === majorWordKey(item.symbol)) {
        sawUnchanged = true; continue;
      }
      if (majorSymbolConflict(item.symbol, key, next, exclusions)) {
        sawDuplicate = true; continue;
      }
      next[key] = {
        value: key, symbol: item.symbol.trim(), reviewed: validation.status === "verified",
        wordLanguage: language, assignmentRevision: assignment.revision,
        source: "dictionary",
      };
      selected.add(key);
      savedDictionary++;
      if (validation.status !== "verified") pronunciationReview++;
      break;
    }
    if (!selected.has(key)) {
      reasons[key] = sawDuplicate ? "duplicate" : sawPhonetic ? "phonetic"
        : sawUnchanged ? "unchanged" : "noCandidate";
    }
  }
  return { next, selected, reasons, savedDictionary, pronunciationReview };
}

/** Persist only after all generation attempts. Retest with the latest stored
 * data so an edit made during dictionary lookup cannot be overwritten. */
async function runGeneration(input: MajorJobInput, signal: AbortSignal): Promise<{
  savedCount: number; requestedCount: number; diagnostics?: MajorGenerationDiagnostics;
}> {
  const mode: JobMode = input.target === undefined ? (input.mode ?? "fill") : "single";
  const fallbackLanguage = input.secondaryLanguage !== input.language
    ? input.secondaryLanguage : undefined;
  const [assignment, fallbackAssignment, stored, otherStored, ordinaryLists] = await Promise.all([
    loadMajorAssignment(input.language),
    fallbackLanguage ? loadMajorAssignment(fallbackLanguage) : Promise.resolve(null),
    loadMajorList(input.language),
    fallbackLanguage ? loadMajorList(fallbackLanguage) : Promise.resolve({} as MajorListEntries),
    loadStoredLists(),
  ]);
  if (signal.aborted) return { savedCount: 0, requestedCount: 0 };
  const requested = input.target !== undefined
    ? [input.target]
    : Array.from({ length: 100 }, (_, index) => input.start + index)
      .filter((n) => mode !== "fill" || !stored[String(n)]);
  const requestedCount = requested.length;
  if (!requestedCount) return { savedCount: 0, requestedCount };

  const initialExclusions = [
    ...majorNumberSymbolSet(ordinaryLists),
    ...Object.values(stored).map((entry) => entry.symbol),
    ...Object.values(otherStored).map((entry) => entry.symbol),
  ];
  const wordsFromOtherLanguage = new Set(Object.values(otherStored).map((entry) => majorWordKey(entry.symbol)));
  const numberSymbols = majorNumberSymbolSet(ordinaryLists);
  for (const word of wordsFromOtherLanguage) numberSymbols.add(word);
  const request = (values: number[], exclusions: string[]) => requestMajorSuggestions({
    start: input.start, values, language: input.language, digits: assignment.digits,
    secondaryLanguage: fallbackLanguage, secondaryDigits: fallbackAssignment?.digits,
    excludedSymbols: exclusions, signal,
  });

  const first = await request(requested, initialExclusions);
  if (signal.aborted) return { savedCount: 0, requestedCount };
  const candidates: MajorSuggestion[] = [...first.items];
  const preview = selectMajorCandidates(requested, candidates, stored, stored, mode,
    input.language, assignment, fallbackLanguage, fallbackAssignment, numberSymbols);

  // Exactly one targeted follow-up. Skip during single-word New requests.
  // The server explicitly reports numbers for which it supplied no candidates.
  // Client-rejected candidates are also retried, but old test mocks without
  // unfilled reporting are not treated as an exhaustive search.
  const reportedMissing = new Set(first.unfilled);
  const hadCandidate = new Set(first.items.map((item) => item.value));
  const retryValues = input.target === undefined ? requested.filter((number) => {
    const key = String(number);
    return !preview.selected.has(key) && (reportedMissing.has(key) || hadCandidate.has(key));
  }).slice(0, 40) : []; // Bound the optional dictionary retry.
  if (retryValues.length && !signal.aborted) {
    try {
      const extra = await request(retryValues, [
        ...initialExclusions, ...candidates.map((item) => item.symbol),
        ...Object.values(preview.next).map((item) => item.symbol),
      ]);
      if (signal.aborted) return { savedCount: 0, requestedCount };
      candidates.push(...extra.items);
    } catch (error) {
      // An optional retry failure must not discard valid first-pass words.
      if (signal.aborted) return { savedCount: 0, requestedCount };
      console.warn("MJ targeted retry unavailable", error);
    }
  }

  const [latestAssignment, latestFallbackAssignment, latestNormalLists] = await Promise.all([
    loadMajorAssignment(input.language),
    fallbackLanguage ? loadMajorAssignment(fallbackLanguage) : Promise.resolve(null),
    loadStoredLists(),
  ]);
  if (latestAssignment.revision !== assignment.revision ||
    (fallbackAssignment && latestFallbackAssignment?.revision !== fallbackAssignment.revision)) {
    throw new Error("MJ-Zuweisung wurde während der Generierung geändert. Bitte neu starten.");
  }
  const latestNumberSymbols = majorNumberSymbolSet(latestNormalLists);
  for (const word of wordsFromOtherLanguage) latestNumberSymbols.add(word);
  let savedCount = 0;
  let report: MajorGenerationDiagnostics | undefined;
  await updateMajorList(input.language, async (latest) => {
    if (signal.aborted) return latest;
    const selected = selectMajorCandidates(requested, candidates, latest, stored, mode,
      input.language, assignment, fallbackLanguage, fallbackAssignment, latestNumberSymbols);
    const next = selected.next;
    let verifiedFallbacks = 0;
    for (const number of requested) {
      const key = String(number);
      if (selected.selected.has(key) || selected.reasons[key] === "edited" ||
        (mode === "fill" && next[key])) continue;
      const word = reviewedMajorFallbacks(number, input.language, assignment.digits)
        .find((candidate) => majorWordKey(candidate) !== majorWordKey(stored[key]?.symbol ?? "") &&
          !majorSymbolConflict(candidate, key, next, latestNumberSymbols));
      if (!word) continue;
      next[key] = { value: key, symbol: word, reviewed: true,
        wordLanguage: input.language, assignmentRevision: assignment.revision, source: "dictionary" };
      selected.selected.add(key);
      delete selected.reasons[key];
      verifiedFallbacks++;
    }
    savedCount = selected.selected.size;
    report = {
      candidates: candidates.length, dictionaryCandidates: candidates.filter((c) => c.source === "dictionary").length,
      retryNumbers: retryValues.length,
      savedDictionary: selected.savedDictionary + verifiedFallbacks,
      pronunciationReview: selected.pronunciationReview,
      unfilledByReason: selected.reasons,
    };
    if (signal.aborted) return latest;
    return next;
  });
  return { savedCount: signal.aborted ? 0 : savedCount, requestedCount,
    diagnostics: signal.aborted ? undefined : report };
}

export function startMajorGenerationJob(input: MajorJobInput): boolean {
  if (!validInput(input)) return false;

  if (input.target !== undefined) {
    const target = input.target;
    const key = singleKey(input.language, target);
    if (singleControllers.has(key)) return false; // One request per value.
    // Do not let a block request and single request race for the same value.
    if (blockController && state.language === input.language && state.start === input.start) return false;
    const current = new AbortController();
    singleControllers.set(key, current);
    publish();
    void (async () => {
      try {
        const result = await runGeneration(input, current.signal);
        if (!current.signal.aborted) {
          singleControllers.delete(key);
          publish({ lastSingleResult: { id: ++nextSingleResultId, language: input.language,
            target, phase: "completed", ...result } });
        }
      } catch (error) {
        if (!current.signal.aborted) {
          singleControllers.delete(key);
          publish({ lastSingleResult: { id: ++nextSingleResultId, language: input.language,
            target, phase: "failed", error: error instanceof Error ? error.message : "MJ-Generierung fehlgeschlagen" } });
        }
      } finally {
        if (singleControllers.get(key) === current) {
          singleControllers.delete(key);
          publish({ lastSingleResult: { id: ++nextSingleResultId, language: input.language,
            target, phase: "cancelled" } });
        }
      }
    })();
    return true;
  }

  // Only one whole-block generate/regenerate/refill may run at a time.
  if (blockController) return false;
  // A block request cannot overlap a still-running New request in that block.
  if (state.activeSingles.some((single) => single.language === input.language &&
    Math.floor(single.target / 100) * 100 === input.start)) return false;
  const current = new AbortController();
  blockController = current;
  const mode = input.mode ?? "fill";
  publish({ phase: "running", language: input.language, start: input.start,
    target: undefined, mode, savedCount: undefined, requestedCount: undefined,
    diagnostics: undefined, error: undefined });
  void (async () => {
    try {
      const result = await runGeneration(input, current.signal);
      if (!current.signal.aborted) publish({ phase: "completed", language: input.language,
        start: input.start, target: undefined, mode, ...result });
    } catch (error) {
      if (!current.signal.aborted) publish({ phase: "failed", language: input.language,
        start: input.start, target: undefined, mode,
        error: error instanceof Error ? error.message : "MJ-Generierung fehlgeschlagen" });
    } finally {
      if (blockController === current) {
        blockController = null;
        if (current.signal.aborted) publish({ phase: "cancelled", language: input.language,
          start: input.start, target: undefined, mode });
      }
    }
  })();
  return true;
}
