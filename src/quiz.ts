import { place, type Instrument, type Place } from './instrument';
import { ACCIDENTAL_LETTERS, fullName, LETTERS, SHARP_NAMES, toMidi, type Note } from './note';
import type { Weights } from './progress';
import type { NoteSet } from './sets';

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

/**
 * Where to play the note, plus three places for nearby notes in the set, from the lowest.
 * All are different pitches, because a note can be played in two places.
 */
export function placeChoices(instrument: Instrument, note: Note, { notes, key, string }: NoteSet): Place[] {
  // The staff doesn't show the note's sharp in a key, so offer the frets on either side too.
  const pool = key ? instrument.notes : notes;
  const byPitch = new Map(pool.map((n) => [toMidi(n), n]));
  const index = [...byPitch.keys()].indexOf(toMidi(note));
  const start = Math.max(0, Math.min(index - pick([0, 1, 2, 3]), byPitch.size - 4));
  return [...byPitch.values()].slice(start, start + 4).map((n) => place(instrument, n, string));
}
