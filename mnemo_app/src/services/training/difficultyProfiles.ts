import type { SurvivalVariant } from "../../types/training";

export type SurvivalTiming = Readonly<{
  initialSeconds: number;
  minSeconds: number;
  maxSeconds: number;
  direction: "decrease" | "constant" | "increase";
  changeSeconds: number;
  interval: number;
}>;

export const maxTimingSeconds = 86400;
export const maxTimingInterval = 10000;

export const difficultyProfiles = {
  classic: { version: 2, firstLength: 3, maxLength: 30, levels: 28 },
  accountNumber: { version: 2, firstLength: 16, maxLength: 16, levels: 18 },
  password: { version: 2, firstLength: 8, maxLength: 32, levels: 31 },
} as const;

export const defaultTimings: Readonly<Record<SurvivalVariant, SurvivalTiming>> = Object.freeze({
  classic: Object.freeze({ initialSeconds: 30, minSeconds: 10, maxSeconds: 600, direction: "decrease", changeSeconds: 1, interval: 3 }),
  accountNumber: Object.freeze({ initialSeconds: 60, minSeconds: 15, maxSeconds: 600, direction: "decrease", changeSeconds: 2, interval: 1 }),
  password: Object.freeze({ initialSeconds: 45, minSeconds: 15, maxSeconds: 600, direction: "decrease", changeSeconds: 1, interval: 3 }),
});

export function isSurvivalTiming(value: unknown): value is SurvivalTiming {
  if (!value || typeof value !== "object") return false;
  const { initialSeconds, minSeconds, maxSeconds, direction, changeSeconds, interval } = value as SurvivalTiming;
  const bounded = (seconds: number) => Number.isSafeInteger(seconds) && seconds >= 1 && seconds <= maxTimingSeconds;
  return bounded(initialSeconds) && bounded(minSeconds) && bounded(maxSeconds) &&
    minSeconds <= initialSeconds && initialSeconds <= maxSeconds &&
    (direction === "decrease" || direction === "constant" || direction === "increase") &&
    Number.isSafeInteger(changeSeconds) && changeSeconds >= (direction === "constant" ? 0 : 1) &&
    changeSeconds <= maxTimingSeconds && Number.isSafeInteger(interval) && interval >= 1 && interval <= maxTimingInterval;
}

export function difficultyAt(variant: SurvivalVariant, level: number, timing = defaultTimings[variant]) {
  const profile = difficultyProfiles[variant];
  if (!Number.isInteger(level) || level < 1 || level > profile.levels) throw new RangeError("Invalid Survival level");
  if (!isSurvivalTiming(timing)) throw new RangeError("Invalid Survival timing");
  const direction = timing.direction === "decrease" ? -1 : timing.direction === "increase" ? 1 : 0;
  const seconds = timing.initialSeconds + direction * timing.changeSeconds * Math.floor((level - 1) / timing.interval);
  return {
    length: Math.min(profile.maxLength, profile.firstLength + level - 1),
    durationMs: 1000 * Math.min(timing.maxSeconds, Math.max(timing.minSeconds, seconds)),
  };
}

export function survivalConfigurationKey(systemKey: string, timing: SurvivalTiming): string {
  return JSON.stringify([systemKey, timing.initialSeconds, timing.minSeconds, timing.maxSeconds,
    timing.direction, timing.changeSeconds, timing.interval]);
}
