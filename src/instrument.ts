import { ACCIDENTAL_LETTERS, LETTERS, toMidi, type Letter, type Note } from './note';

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

export interface Instrument {
  /** Saved in recordings, so it can't change. */
  id: string;
  name: string;
  /** Highest first. */
  strings: InstrumentString[];
  /** MIDI numbers of the lowest and highest notes. */
  lowest: number;
  highest: number;
  lastFret: number;
  /** Low to high. */
  notes: Note[];
}

interface InstrumentOptions {
  id: string;
  name: string;
  /** Highest first. */
  strings: InstrumentString[];
  /** The last fret to practice on each string. */
  lastFret: number;
}

export function createInstrument({ id, name, strings, lastFret }: InstrumentOptions): Instrument {
  const lowest = strings.at(-1)!.midi;
  const highest = strings[0].midi + lastFret;

  const naturals = inRange(LETTERS, '');
  const sharps = inRange(ACCIDENTAL_LETTERS['#'], '#');
  const flats = inRange(ACCIDENTAL_LETTERS.b, 'b');
  const notes = [...naturals, ...sharps, ...flats].sort((a, b) => toMidi(a) - toMidi(b));

  function inRange(letters: readonly Letter[], accidental: Note['accidental']): Note[] {
    return [1, 2, 3, 4, 5, 6, 7]
      .flatMap((octave) => letters.map((letter): Note => ({ letter, accidental, octave })))
      .filter((note) => toMidi(note) >= lowest && toMidi(note) <= highest);
  }

  return { id, name, strings, lowest, highest, lastFret, notes };
}

/** Where to play a note: on the named string, or else at its lowest fret. */
export function place({ strings }: Instrument, note: Note, stringName?: string): Place {
  const midi = toMidi(note);
  // The first string that can reach a note gives its lowest fret.
  const index = strings.findIndex((s) => (stringName ? s.name === stringName : s.midi <= midi));
  if (index < 0) throw new RangeError(`Below the instrument's range: MIDI ${midi}`);
  const string = strings[index];
  return { string: string.name, line: index + 1, fret: midi - string.midi };
}

/** E.g. "A string, fret 2". */
export function position(instrument: Instrument, note: Note, stringName?: string): string {
  const { string, fret } = place(instrument, note, stringName);
  return fret === 0 ? `open ${string} string` : `${string} string, fret ${fret}`;
}
