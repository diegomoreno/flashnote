import { ACCIDENTAL_LETTERS, fullName, LETTERS, SHARP_NAMES, type Note } from './note';
import type { Weights } from './progress';

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** A random note that differs from the previous one, favoring higher weights. */
export function nextNote(notes: Note[], weights: Weights, previous?: Note): Note {
  const weightOf = (note: Note) => weights[fullName(note)] ?? 1;
  const candidates = notes.filter((note) => note !== previous);
  let roll = Math.random() * candidates.reduce((sum, note) => sum + weightOf(note), 0);
  return candidates.find((note) => (roll -= weightOf(note)) < 0)!;
}

/**
 * The note's name plus three nearby ones, in musical order from the lowest.
 * All have the note's accidental, because the staff shows it.
 */
export function choices({ letter, accidental }: Note): string[] {
  const letters = accidental ? ACCIDENTAL_LETTERS[accidental] : LETTERS;
  const start = letters.indexOf(letter) - pick([0, 1, 2, 3]);
  return [0, 1, 2, 3].map((i) => letters[(start + i + letters.length) % letters.length] + accidental);
}

/**
 * Four neighboring names in a key with sharps, e.g. E, F, F#, G. Flats would give themselves away.
 * Offers the note's letter with and without its sharp, because that's the easy mistake.
 */
export function keyChoices(note: Note): string[] {
  const index = SHARP_NAMES.indexOf(note.letter);
  const start = index - pick(ACCIDENTAL_LETTERS['#'].includes(note.letter) ? [0, 1, 2] : [0, 1, 2, 3]);
  return [0, 1, 2, 3].map((i) => SHARP_NAMES[(start + i + SHARP_NAMES.length) % SHARP_NAMES.length]);
}
