import { fullName, LETTERS, noteName, type Note } from './note';

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** How likely each note is to come up, by full name. Notes that aren't listed have a weight of 1. */
export type Weights = Record<string, number>;

// A missed note is this many times as likely to come up. Each right answer lowers that by one.
const MISSED_WEIGHT = 4;

/** The weights after answering a note. */
export function updateWeights(weights: Weights, note: Note, isCorrect: boolean): Weights {
  const { [fullName(note)]: weight = 1, ...rest } = weights;
  const updated = isCorrect ? weight - 1 : MISSED_WEIGHT;
  return updated > 1 ? { ...rest, [fullName(note)]: updated } : rest;
}

/** Results for one note. Wrong tries are other notes played while looking for it. */
export interface Result {
  right: number;
  missed: number;
  wrongTries: number;
}

/** Results by full note name. Notes that haven't been answered aren't listed. */
export type Results = Record<string, Result>;

/** The results after answering a note. */
export function updateResults(results: Results, note: Note, isCorrect: boolean, wrongTries: number): Results {
  const old = results[fullName(note)] ?? { right: 0, missed: 0, wrongTries: 0 };
  return {
    ...results,
    [fullName(note)]: {
      right: old.right + (isCorrect ? 1 : 0),
      missed: old.missed + (isCorrect ? 0 : 1),
      wrongTries: old.wrongTries + wrongTries,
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

/** The note's name plus three nearby ones, in musical order from the lowest. */
export function choices(note: Note): string[] {
  const index = LETTERS.indexOf(note.letter);
  // A window of four neighboring letters that contains the answer.
  const start = index - pick([0, 1, 2, 3]);
  return [0, 1, 2, 3].map((i) => {
    const letter = LETTERS[(start + i + LETTERS.length) % LETTERS.length];
    return letter === note.letter ? noteName(note) : letter;
  });
}
