import { fullName, type Note } from './note';
import { addTime, isSlow } from './speed';

export type Mode = 'choice' | 'text' | 'mic';

/** How likely each note is to come up, by full name. Notes that aren't listed have a weight of 1. */
export type Weights = Record<string, number>;

/** Results for one note. Wrong tries are other notes played while looking for it. */
export interface Result {
  right: number;
  missed: number;
  wrongTries: number;
  /** Seconds taken by the latest right answers. */
  times: number[];
}

/** Results by full note name. Notes that haven't been answered aren't listed. */
export type Results = Record<string, Result>;

/** Everything remembered about the player's answers. */
export interface Progress {
  weights: Weights;
  results: Results;
  /** Seconds taken by recent right answers, by mode. Playing takes longer than clicking. */
  pace: Partial<Record<Mode, number[]>>;
}

export const NO_PROGRESS: Progress = { weights: {}, results: {}, pace: {} };

export interface Answer {
  note: Note;
  mode: Mode;
  isCorrect: boolean;
  wrongTries: number;
  seconds: number;
}

/** The progress after answering a card. */
export function recordAnswer({ weights, results, pace }: Progress, answer: Answer): Progress {
  const { note, mode, isCorrect, seconds } = answer;
  const slow = isSlow(seconds, pace[mode]);
  return {
    weights: updateWeights(weights, note, isCorrect ? (slow ? 'slow' : 'right') : 'missed'),
    results: updateResults(results, answer),
    pace: isCorrect ? { ...pace, [mode]: addTime(pace[mode], seconds) } : pace,
  };
}

// A missed note is this many times as likely to come up. Each right answer lowers that by one.
const MISSED_WEIGHT = 4;
// A right but slow answer doesn't lower it below this.
const SLOW_WEIGHT = 2;

export type Outcome = 'right' | 'slow' | 'missed';

/** The weights after answering a note. */
export function updateWeights(weights: Weights, note: Note, outcome: Outcome): Weights {
  const { [fullName(note)]: weight = 1, ...rest } = weights;
  const lowered = Math.max(weight - 1, outcome === 'slow' ? SLOW_WEIGHT : 1);
  const updated = outcome === 'missed' ? MISSED_WEIGHT : lowered;
  return updated > 1 ? { ...rest, [fullName(note)]: updated } : rest;
}

// Few enough that the time shown follows recent progress.
const TIMES_PER_NOTE = 5;

function updateResults(results: Results, { note, isCorrect, wrongTries, seconds }: Answer): Results {
  const old = results[fullName(note)] ?? { right: 0, missed: 0, wrongTries: 0, times: [] };
  return {
    ...results,
    [fullName(note)]: {
      right: old.right + (isCorrect ? 1 : 0),
      missed: old.missed + (isCorrect ? 0 : 1),
      wrongTries: old.wrongTries + wrongTries,
      times: isCorrect ? addTime(old.times, seconds, TIMES_PER_NOTE) : old.times,
    },
  };
}
