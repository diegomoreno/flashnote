import { LETTERS, toMidi, type Letter, type Note } from './note';

export interface InstrumentString {
  name: string;
  /** The open string's note. */
  midi: number;
}

export interface Place {
  string: string;
  /** Tab line, from 1 at the top. */
  line: number;
  fret: number;
}

export interface NoteSet {
  notes: Note[];
  /** Major key whose signature is drawn, so the notes themselves are drawn without accidentals. */
  key?: string;
}

export interface Instrument {
  name: string;
  /** Highest first, like the lines of its tab. */
  strings: InstrumentString[];
  /** MIDI numbers of the lowest and highest notes. */
  lowest: number;
  highest: number;
  /** Every note the app can ask for, low to high. */
  notes: Note[];
  /** Sets of notes to practice, by heading and name. */
  setGroups: Record<string, Record<string, NoteSet>>;
}

interface InstrumentOptions {
  name: string;
  /** Highest first. */
  strings: InstrumentString[];
  /** The last fret in first position. */
  lastFret: number;
}

/** A fretted instrument. */
export function createInstrument({ name, strings, lastFret }: InstrumentOptions): Instrument {
  const lowest = strings.at(-1)!.midi;
  const highest = strings[0].midi + lastFret;

  const naturals = inRange(LETTERS, '');
  // Left out: E#, B#, Cb and Fb, which are rare names for natural notes.
  const sharps = inRange(['C', 'D', 'F', 'G', 'A'], '#');
  const flats = inRange(['D', 'E', 'G', 'A', 'B'], 'b');
  const notes = [...naturals, ...sharps, ...flats].sort((a, b) => toMidi(a) - toMidi(b));

  function inRange(letters: readonly Letter[], accidental: Note['accidental']): Note[] {
    return [1, 2, 3, 4, 5, 6, 7]
      .flatMap((octave) => letters.map((letter): Note => ({ letter, accidental, octave })))
      .filter((note) => toMidi(note) >= lowest && toMidi(note) <= highest);
  }

  function onString(stringName: string): NoteSet {
    return { notes: naturals.filter((note) => place({ strings }, note).string === stringName) };
  }

  function inKey(key: string, sharpLetters: string): NoteSet {
    return { key, notes: notes.filter((note) => note.accidental === (sharpLetters.includes(note.letter) ? '#' : '')) };
  }

  return {
    name,
    strings,
    lowest,
    highest,
    notes,
    setGroups: {
      'All strings': {
        'Natural notes': { notes: naturals },
        Everything: { notes },
        Sharps: { notes: sharps },
        Flats: { notes: flats },
      },
      Strings: {
        ...Object.fromEntries(strings.map((string) => [`${string.name} string`, onString(string.name)]).reverse()),
        'Open strings': { notes: naturals.filter((note) => place({ strings }, note).fret === 0) },
      },
      Keys: {
        'Key of G': inKey('G', 'F'),
        'Key of D': inKey('D', 'FC'),
        'Key of A': inKey('A', 'FCG'),
      },
    },
  };
}

/** Every set of notes to practice, by name. */
export function noteSets({ setGroups }: Instrument): Record<string, NoteSet> {
  return Object.assign({}, ...Object.values(setGroups));
}

/** The string and fret for a note in first position. */
export function place({ strings }: Pick<Instrument, 'strings'>, note: Note): Place {
  const midi = toMidi(note);
  // The first string that can reach a note gives its lowest fret.
  const index = strings.findIndex((s) => s.midi <= midi);
  if (index < 0) throw new RangeError(`Below the instrument's range: MIDI ${midi}`);
  const string = strings[index];
  return { string: string.name, line: index + 1, fret: midi - string.midi };
}

/** Where to play a note in first position, e.g. "A string, fret 2". */
export function position(instrument: Instrument, note: Note): string {
  const { string, fret } = place(instrument, note);
  return fret === 0 ? `open ${string} string` : `${string} string, fret ${fret}`;
}
