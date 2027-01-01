// "Slow" compares an answer with the player's own recent ones, so it adapts as they improve.
const SLOW_RATIO = 1.5;
const RECENT = 20;
const MIN_ANSWERS = 5; // enough to know what's typical

export function addTime(times: number[] = [], seconds: number, keep = RECENT): number[] {
  return [...times, seconds].slice(-keep);
}

export function isSlow(seconds: number, recent: number[] = []): boolean {
  return recent.length >= MIN_ANSWERS && seconds > SLOW_RATIO * median(recent);
}

/** Used instead of the mean, so one long break doesn't count for much. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
