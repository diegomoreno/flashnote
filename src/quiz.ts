import { fullName, LETTERS, type Letter, type Note } from './note';
import { addTime } from './speed';

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** How likely each note is to come up, by full name. Notes that aren't listed have a weight of 1. */
export type Weights = Record<string, number>;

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

/** Results for one note. Wrong tries are other notes played while looking for it. */
export interface Result {
  right: number;
  missed: number;
  wrongTries: number;
  /** Seconds taken by the latest right answers. Missing in results saved by older versions. */
  times?: number[];
}

/** Results by full note name. Notes that haven't been answered aren't listed. */
export type Results = Record<string, Result>;

/** The results after answering a note. */
export function updateResults(
  results: Results,
  note: Note,
  isCorrect: boolean,
  wrongTries: number,
  seconds: number,
): Results {
  const old: Result = results[fullName(note)] ?? { right: 0, missed: 0, wrongTries: 0 };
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

/** A random note that differs from the previous one, favoring higher weights. */
export function nextNote(notes: Note[], weights: Weights, previous?: Note): Note {
  const weightOf = (note: Note) => weights[fullName(note)] ?? 1;
  const candidates = notes.filter((note) => note !== previous);
  let roll = Math.random() * candidates.reduce((sum, note) => sum + weightOf(note), 0);
  return candidates.find((note) => (roll -= weightOf(note)) < 0)!;
}

/** The note's name plus three nearby natural ones, in musical order from the lowest. */
export function choices(note: Note): string[] {
  const index = LETTERS.indexOf(note.letter);
  // A window of four neighboring letters that contains the answer.
  const start = index - pick([0, 1, 2, 3]);
  return [0, 1, 2, 3].map((i) => letterAt(start + i));
}

const SHARP_LETTERS = 'CDFGA';
const FLAT_LETTERS = 'DEGAB';

/**
 * Four names for a card where sharps and flats are possible: the note's letter and a neighbor, each
 * with and without the accidental, e.g. F, F#, G, G#. A lone sharp would give itself away.
 */
export function accidentalChoices(note: Note): string[] {
  const signs = (['#', 'b'] as const).filter((sign) =>
    note.accidental ? sign === note.accidental : lettersFor(sign).includes(note.letter),
  );
  const sign = pick(signs);
  const index = LETTERS.indexOf(note.letter);
  const start = pick([index - 1, index].filter((i) => [i, i + 1].every((j) => lettersFor(sign).includes(letterAt(j)))));
  return [letterAt(start), letterAt(start + 1)].flatMap((letter) =>
    sign === '#' ? [letter, letter + sign] : [letter + sign, letter],
  );
}

function lettersFor(sign: '#' | 'b'): string {
  return sign === '#' ? SHARP_LETTERS : FLAT_LETTERS;
}

function letterAt(index: number): Letter {
  return LETTERS[(index + LETTERS.length) % LETTERS.length];
}
