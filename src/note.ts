export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
export type Letter = (typeof LETTERS)[number];

export interface Note {
  letter: Letter;
  accidental: '' | '#' | 'b';
  octave: number;
}

/** Leaves out E#, B#, Cb and Fb, which are rare names for natural notes. */
export const ACCIDENTAL_LETTERS: Record<'#' | 'b', readonly Letter[]> = {
  '#': ['C', 'D', 'F', 'G', 'A'],
  b: ['D', 'E', 'G', 'A', 'B'],
};

const SEMITONES: Record<Letter, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHIFT = { '': 0, '#': 1, b: -1 };

/** E.g. "F#". */
export function noteName(note: Note): string {
  return note.letter + note.accidental;
}

/** E.g. "F#4". */
export function fullName(note: Note): string {
  return noteName(note) + note.octave;
}

/** Reads a typed name such as "f#" as "F#", or undefined if it isn't a note name. */
export function parseName(text: string): string | undefined {
  const match = /^([a-g])([#b]?)$/i.exec(text.trim());
  return match ? match[1].toUpperCase() + match[2].toLowerCase() : undefined;
}

/** The twelve names from C to B. */
export const SHARP_NAMES = LETTERS.flatMap((l) => (ACCIDENTAL_LETTERS['#'].includes(l) ? [l, `${l}#`] : [l]));
const FLAT_NAMES = LETTERS.flatMap((l) => (ACCIDENTAL_LETTERS.b.includes(l) ? [`${l}b`, l] : [l]));

/** E.g. "F#4", or "Gb4" with flats. */
export function midiName(midi: number, useFlats = false): string {
  const names = useFlats ? FLAT_NAMES : SHARP_NAMES;
  return names[midi % 12] + (Math.floor(midi / 12) - 1);
}

export function toMidi(note: Note): number {
  return 12 * (note.octave + 1) + SEMITONES[note.letter] + SHIFT[note.accidental];
}

/** A4 is MIDI number 69, tuned to 440 Hz. */
export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function hzToMidi(hz: number): number {
  return Math.round(69 + 12 * Math.log2(hz / 440));
}
