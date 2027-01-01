import { place, type Instrument, type InstrumentString } from './instrument';
import { toMidi, type Note } from './note';
import type { Key } from './stave';

export interface NoteSet {
  notes: Note[];
  /** Major key signature to draw in place of accidentals. */
  key?: Key;
  /** The string to play the notes on. */
  string?: string;
}

/** By heading, then name. */
export function setGroups(instrument: Instrument): Record<string, Record<string, NoteSet>> {
  const { notes, strings, lastFret } = instrument;
  const naturals = withAccidental('');

  function withAccidental(accidental: Note['accidental']): Note[] {
    return notes.filter((note) => note.accidental === accidental);
  }

  function onString({ name, midi }: InstrumentString): NoteSet {
    return { string: name, notes: notes.filter((note) => toMidi(note) >= midi && toMidi(note) <= midi + lastFret) };
  }

  function inKey(key: Key, sharpLetters: string): NoteSet {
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
      ...Object.fromEntries(strings.map((string) => [`${string.name} string`, onString(string)]).reverse()),
      'Open strings': { notes: naturals.filter((note) => place(instrument, note).fret === 0) },
    },
    Keys: {
      'Key of G': inKey('G', 'F'),
      'Key of D': inKey('D', 'FC'),
      'Key of A': inKey('A', 'FCG'),
    },
  };
}

export function noteSets(instrument: Instrument): Record<string, NoteSet> {
  return Object.assign({}, ...Object.values(setGroups(instrument)));
}
