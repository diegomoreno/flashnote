export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

export interface Note {
  letter: Letter;
  accidental: '' | '#' | 'b';
  octave: number;
}

const SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHIFT = { '': 0, '#': 1, b: -1 };

/** Name without the octave, e.g. "F#". */
export function noteName(note: Note): string {
  return note.letter + note.accidental;
}

export function toMidi(note: Note): number {
  return 12 * (note.octave + 1) + SEMITONES[note.letter] + SHIFT[note.accidental];
}
