import { place, type Instrument } from './instrument';
import type { Note } from './note';

export interface NoteSet {
  notes: Note[];
  /** Major key signature to draw in place of accidentals. */
  key?: string;
}

/** The instrument's practice sets, by heading, then name. */
export function setGroups(instrument: Instrument): Record<string, Record<string, NoteSet>> {
  const { notes, strings } = instrument;
  const naturals = withAccidental('');

  function withAccidental(accidental: Note['accidental']): Note[] {
    return notes.filter((note) => note.accidental === accidental);
  }

  function onString(stringName: string): NoteSet {
    return { notes: naturals.filter((note) => place(instrument, note).string === stringName) };
  }

  function inKey(key: string, sharpLetters: string): NoteSet {
    return { key, notes: notes.filter((note) => note.accidental === (sharpLetters.includes(note.letter) ? '#' : '')) };
  }

  return {
    'All strings': {
      'Natural notes': { notes: naturals },
      Everything: { notes },
      Sharps: { notes: withAccidental('#') },
      Flats: { notes: withAccidental('b') },
    },
    Strings: {
      ...Object.fromEntries(strings.map((string) => [`${string.name} string`, onString(string.name)]).reverse()),
      'Open strings': { notes: naturals.filter((note) => place(instrument, note).fret === 0) },
    },
    Keys: {
      'Key of G': inKey('G', 'F'),
      'Key of D': inKey('D', 'FC'),
      'Key of A': inKey('A', 'FCG'),
    },
  };
}

/** The same sets, by name alone. */
export function noteSets(instrument: Instrument): Record<string, NoteSet> {
  return Object.assign({}, ...Object.values(setGroups(instrument)));
}
