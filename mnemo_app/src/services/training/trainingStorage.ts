import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SurvivalVariant } from "../../types/training";

const HISTORY = "@mnemo_training_history_v1";
const TUTORIAL = "@mnemo_training_password_tutorial_v1";
const LIMIT = 150;
const BEST_LIMIT = 40;

type Stats = { hints?: number; date: string; durationMs: number };
export type RecallStats = Stats & {
  mode: "recall"; sourceId: string; questions: number; correct: number; repeats: number;
  assisted?: number; retryAttempts?: number; retryCorrect?: number;
};
export type SurvivalStats = Stats & {
  memorizationMs?: number; recallMs?: number;
  mode: SurvivalVariant; profileVersion: number; configuration: string;
  completedLevels: number; recalledCharacters: number; finalLength: number;
};
type Record = RecallStats | SurvivalStats;
type History = { version: 1; entries: Record[]; bests: SurvivalStats[] };

function sanitize(record: Record | null): Record | undefined {
  if (!record || typeof record.date !== "string" || !Number.isFinite(Date.parse(record.date)) ||
      !Number.isFinite(record.durationMs) || record.durationMs < 0) return;
  const { date, durationMs } = record;
  const count = (value: number) => Number.isSafeInteger(value) && value >= 0;
  const help = record.hints !== undefined && count(record.hints) ? { hints: record.hints } : {};
  if (record.mode === "recall") {
    const { sourceId, questions, correct, repeats } = record;
    if (typeof sourceId !== "string" || !count(questions) || !count(correct) ||
        !count(repeats) || correct > questions || repeats > questions) return;
    const { retryAttempts, retryCorrect } = record;
    const retries = retryAttempts !== undefined && retryCorrect !== undefined &&
      count(retryAttempts) && count(retryCorrect) && retryCorrect <= retryAttempts ? { retryAttempts, retryCorrect } : {};
    const assisted = record.assisted !== undefined && count(record.assisted) && record.assisted <= questions - correct + repeats
      ? { assisted: record.assisted } : {};
    return { ...assisted, ...help, mode: "recall", date, durationMs, sourceId, questions, correct, repeats, ...retries };
  }
  const { mode, configuration, profileVersion, completedLevels, recalledCharacters, finalLength } = record;
  if ((mode !== "classic" && mode !== "accountNumber" && mode !== "password") ||
      typeof configuration !== "string" || !count(profileVersion) || !count(completedLevels) ||
      !count(recalledCharacters) || !count(finalLength)) return;
  const { memorizationMs, recallMs } = record;
  const times = typeof memorizationMs === "number" && typeof recallMs === "number" &&
    Number.isFinite(memorizationMs + recallMs) && memorizationMs >= 0 && recallMs >= 0
    ? { memorizationMs, recallMs } : {};
  return { ...times, ...help, mode, date, durationMs, configuration, profileVersion, completedLevels, recalledCharacters, finalLength };
}

async function readHistory(): Promise<History> {
  const raw = await AsyncStorage.getItem(HISTORY);
  const empty: History = { version: 1, entries: [], bests: [] };
  if (raw === null) return empty;
  try {
    const parsed: Partial<History> | null = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.entries) || !Array.isArray(parsed.bests)) return empty;
    return {
      version: 1, entries: parsed.entries.slice(0, LIMIT).map(sanitize).filter(row => row !== undefined),
      bests: parsed.bests.slice(0, BEST_LIMIT).map(sanitize).filter(row => row !== undefined && row.mode !== "recall"),
    };
  } catch {
    return empty;
  }
}

type BestIdentity = Pick<SurvivalStats, "mode" | "configuration" | "profileVersion" | "hints">;

function sameConfiguration(a: BestIdentity, b: BestIdentity): boolean {
  const tier = (row: BestIdentity) => row.hints === undefined ? "legacy" : row.hints > 0 ? "assisted" : "unaided";
  return tier(a) === tier(b) && a.mode === b.mode && a.configuration === b.configuration && a.profileVersion === b.profileVersion;
}

let pending: Promise<unknown> = Promise.resolve();

export async function loadSurvivalBest(identity: BestIdentity): Promise<SurvivalStats | undefined> {
  await pending;
  return (await readHistory()).bests.find(row => sameConfiguration(row, identity));
}

export function recordTraining(record: RecallStats): Promise<undefined>;
export function recordTraining(record: SurvivalStats): Promise<SurvivalStats | undefined>;
export function recordTraining(record: Record): Promise<SurvivalStats | undefined> {
  const safe = sanitize(record);
  const operation = pending.then(async () => {
    if (!safe) return;
    const history = await readHistory();
    history.entries = [safe, ...history.entries].slice(0, LIMIT);
    let best: SurvivalStats | undefined;
    if (safe.mode !== "recall") {
      const current = history.bests.find(row => sameConfiguration(row, safe));
      best = current && current.completedLevels >= safe.completedLevels ? current : safe;
      history.bests = [best, ...history.bests.filter(row => !sameConfiguration(row, safe))].slice(0, BEST_LIMIT);
    }
    await AsyncStorage.setItem(HISTORY, JSON.stringify(history));
    return best;
  });
  pending = operation.catch(() => undefined);
  return operation;
}

export async function hasSeenPasswordTutorial(): Promise<boolean> {
  return (await AsyncStorage.getItem(TUTORIAL)) === "seen";
}

export function markPasswordTutorialSeen(): Promise<void> {
  return AsyncStorage.setItem(TUTORIAL, "seen");
}
