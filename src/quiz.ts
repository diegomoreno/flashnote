import { LETTERS, noteName, type Note } from './note';

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/** A random note that differs from the previous one. */
export function nextNote(notes: Note[], previous?: Note): Note {
  return pick(notes.filter((note) => note !== previous));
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
