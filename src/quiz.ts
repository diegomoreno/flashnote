import { fullName, LETTERS, SHARP_NAMES, type Letter, type Note } from './note';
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

/**
 * Four neighboring names for a card in a key with sharps, e.g. E, F, F#, G. Flats would give
 * themselves away. A letter that can be sharp is offered both ways, because that's the easy mistake.
 */
export function keyChoices(note: Note): string[] {
  const index = SHARP_NAMES.indexOf(note.letter);
  const start = index - pick(SHARP_LETTERS.includes(note.letter) ? [0, 1, 2] : [0, 1, 2, 3]);
  return [0, 1, 2, 3].map((i) => SHARP_NAMES[(start + i + SHARP_NAMES.length) % SHARP_NAMES.length]);
}

function lettersFor(sign: '#' | 'b'): string {
  return sign === '#' ? SHARP_LETTERS : FLAT_LETTERS;
}

function letterAt(index: number): Letter {
  return LETTERS[(index + LETTERS.length) % LETTERS.length];
}
