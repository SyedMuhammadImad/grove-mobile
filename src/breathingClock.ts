export type BreathingClock = { at: number | null; elapsedMs: number };
export function startBreathing(clock: BreathingClock, now: number): BreathingClock {
  return { at: now, elapsedMs: clock.elapsedMs };
}
export function elapsedBreathing(clock: BreathingClock, now: number, durationMs: number): number {
  return Math.min(durationMs, clock.elapsedMs + (clock.at === null ? 0 : Math.max(0, now - clock.at)));
}
export function pauseBreathing(clock: BreathingClock, now: number, durationMs: number): BreathingClock {
  if (clock.at === null) return clock;
  return { at: null, elapsedMs: elapsedBreathing(clock, now, durationMs) };
}
