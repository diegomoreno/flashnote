import { LETTERS, toMidi, type Letter, type Note } from './note';

// Highest first, so the first string that can reach a note gives its lowest fret.
const STRINGS = [
  { name: 'E', midi: 76 },
  { name: 'A', midi: 69 },
  { name: 'D', midi: 62 },
  { name: 'G', midi: 55 },
];

export const LOWEST = STRINGS[3].midi; // G3, open G string
export const HIGHEST = STRINGS[0].midi + 7; // B5, 7th fret on the E string

/** Natural notes in first position, low to high. */
export const NATURALS = inRange(LETTERS, '');
// Left out: E#, B#, Cb and Fb, which are rare names for natural notes.
const SHARPS = inRange(['C', 'D', 'F', 'G', 'A'], '#');
const FLATS = inRange(['D', 'E', 'G', 'A', 'B'], 'b');

/** Every note the app can ask for, low to high. */
export const ALL_NOTES = [...NATURALS, ...SHARPS, ...FLATS].sort((a, b) => toMidi(a) - toMidi(b));

function inRange(letters: readonly Letter[], accidental: Note['accidental']): Note[] {
  return [3, 4, 5]
    .flatMap((octave) => letters.map((letter): Note => ({ letter, accidental, octave })))
    .filter((note) => toMidi(note) >= LOWEST && toMidi(note) <= HIGHEST);
}

export interface Place {
  string: string;
  /** Tab line, from 1 at the top (E) to 4 (G). */
  line: number;
  fret: number;
}

/** The string and fret for a note in first position. */
export function place(note: Note): Place {
  const midi = toMidi(note);
  const index = STRINGS.findIndex((s) => s.midi <= midi);
  if (index < 0) throw new RangeError(`Below mandolin range: MIDI ${midi}`);
  const string = STRINGS[index];
  return { string: string.name, line: index + 1, fret: midi - string.midi };
}

/** Where to play a note in first position, e.g. "A string, fret 2". */
export function position(note: Note): string {
  const { string, fret } = place(note);
  return fret === 0 ? `open ${string} string` : `${string} string, fret ${fret}`;
}

export interface NoteSet {
  notes: Note[];
  /** Major key whose signature is drawn, so the notes themselves are drawn without accidentals. */
  key?: string;
}

/** Sets of notes to practice, by heading and name. */
export const SET_GROUPS: Record<string, Record<string, NoteSet>> = {
  'All strings': {
    'Natural notes': { notes: NATURALS },
    Everything: { notes: ALL_NOTES },
    Sharps: { notes: SHARPS },
    Flats: { notes: FLATS },
  },
  Strings: {
    'G string': onString('G'),
    'D string': onString('D'),
    'A string': onString('A'),
    'E string': onString('E'),
    'Open strings': { notes: NATURALS.filter((note) => place(note).fret === 0) },
  },
  Keys: {
    'Key of G': inKey('G', 'F'),
    'Key of D': inKey('D', 'FC'),
    'Key of A': inKey('A', 'FCG'),
  },
};

/** Every set of notes to practice, by name. */
export const NOTE_SETS: Record<string, NoteSet> = Object.assign({}, ...Object.values(SET_GROUPS));

function onString(name: string): NoteSet {
  return { notes: NATURALS.filter((note) => place(note).string === name) };
}

function inKey(key: string, sharps: string): NoteSet {
  return { key, notes: ALL_NOTES.filter((note) => note.accidental === (sharps.includes(note.letter) ? '#' : '')) };
}
