import type { SurvivalVariant } from "../../types/training";
import { defaultTimings, difficultyAt, difficultyProfiles, isSurvivalTiming, type SurvivalTiming } from "./difficultyProfiles";
import { matchesSequence, type SurvivalSequence } from "./sequenceGenerator";

export type RoundTime = Readonly<{ level: number; correct: boolean; memorizationMs: number; recallMs: number }>;

export function survivalTotals(rounds: readonly RoundTime[]) {
  const memorizationMs = rounds.reduce((sum, round) => sum + round.memorizationMs, 0);
  const recallMs = rounds.reduce((sum, round) => sum + round.recallMs, 0);
  const count = rounds.length || 1;
  return { memorizationMs, recallMs, averageMemorizationMs: memorizationMs / count, averageRecallMs: recallMs / count };
}

type Round = Readonly<{ startedAt: number; sequence: SurvivalSequence; deadline: number; durationMs: number }>;

export type SurvivalRun = Readonly<{
  rounds: readonly RoundTime[];
  variant: SurvivalVariant;
  hints: number;
  roundHints: number;
  level: number;
  timing: SurvivalTiming;
  completedLevels: number;
  recalledCharacters: number;
  startedAt: number;
}> & (
  { phase: "ready" } |
  { phase: "memorization"; round: Round } |
  { phase: "recall"; round: Round; recallAt: number; pendingAnswer?: string } |
  { phase: "interrupted"; finishedAt: number } |
  { phase: "levelComplete" | "completed" | "gameOver"; round: Round; answer: string; finishedAt: number }
);

export function createRun(variant: SurvivalVariant, now: number, timing = defaultTimings[variant]): SurvivalRun {
  if (!isSurvivalTiming(timing)) throw new RangeError("Invalid Survival timing");
  return { variant, rounds: [], hints: 0, roundHints: 0, timing: Object.freeze({ ...timing }), startedAt: now, level: 1, completedLevels: 0, recalledCharacters: 0, phase: "ready" };
}

export function startRound(run: SurvivalRun, sequence: SurvivalSequence, now: number): SurvivalRun {
  if (run.phase !== "ready" && run.phase !== "levelComplete") return run;
  const level = run.phase === "levelComplete" ? run.level + 1 : run.level;
  const { length, durationMs } = difficultyAt(run.variant, level, run.timing);
  const actualLength = run.variant === "classic" ? sequence.units.length : [...sequence.value].length;
  if (actualLength !== length) throw new RangeError("Sequence length does not match the Survival level");
  return { variant: run.variant, rounds: run.rounds, hints: run.hints, roundHints: 0, timing: run.timing, startedAt: run.startedAt, level, completedLevels: run.completedLevels,
    recalledCharacters: run.recalledCharacters, phase: "memorization",
    round: { sequence, startedAt: now, deadline: now + durationMs, durationMs },
  };
}

export function advanceDeadline(run: SurvivalRun, now: number): SurvivalRun {
  return run.phase === "memorization" && now >= run.round.deadline ? enterRecall(run, now) : run;
}

export function enterRecall(run: SurvivalRun, now: number): SurvivalRun {
  return run.phase === "memorization" ? { ...run, phase: "recall", recallAt: Math.max(now, run.round.startedAt) } : run;
}

export function interruptMemorization(run: SurvivalRun, now: number): SurvivalRun {
  if (run.phase !== "memorization") return run;
  const { round: _round, ...remaining } = run;
  return { ...remaining, phase: "interrupted", finishedAt: now };
}

export function countSurvivalHint(run: SurvivalRun): SurvivalRun {
  return run.phase === "recall" ? { ...run, hints: run.hints + 1, roundHints: run.roundHints + 1 } : run;
}

export function submitRecall(run: SurvivalRun, answer: string, now: number): SurvivalRun {
  if (run.phase !== "recall" || run.pendingAnswer !== undefined) return run;
  if (!matchesSequence(run.round.sequence, answer)) return { ...run, pendingAnswer: answer };
  return finishRound(run, answer, now, true);
}

export function editRecall(run: SurvivalRun): SurvivalRun {
  if (run.phase !== "recall" || run.pendingAnswer === undefined) return run;
  return { ...run, pendingAnswer: undefined };
}

export function confirmIncorrect(run: SurvivalRun, now: number): SurvivalRun {
  if (run.phase !== "recall" || run.pendingAnswer === undefined) return run;
  return finishRound(run, run.pendingAnswer, now, false);
}

function finishRound(run: Extract<SurvivalRun, { phase: "recall" }>, answer: string, now: number, correct: boolean): SurvivalRun {
  const { pendingAnswer: _pending, recallAt, ...rest } = run;
  const finishedAt = Math.max(now, recallAt);
  const rounds = [...run.rounds, {
    level: run.level, correct, memorizationMs: recallAt - run.round.startedAt, recallMs: finishedAt - recallAt,
  }];
  if (!correct) return { ...rest, rounds, phase: "gameOver", answer, finishedAt };
  return {
    ...rest, rounds, answer, finishedAt, completedLevels: run.level,
    recalledCharacters: run.recalledCharacters + [...run.round.sequence.value].length,
    phase: run.level === difficultyProfiles[run.variant].levels ? "completed" : "levelComplete",
  };
}
