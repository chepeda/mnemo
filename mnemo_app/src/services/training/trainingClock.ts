let lastTime = 0;
export function trainingNow() {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (Number.isFinite(now)) lastTime = Math.max(lastTime, now);
  return lastTime;
}

export function durationLabel(durationMs: number): string {
  const seconds = Math.max(0, Math.floor(durationMs / 1000));
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
