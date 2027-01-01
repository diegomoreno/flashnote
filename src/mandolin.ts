import { LETTERS, toMidi, type Note } from './note';

// Highest first, so the first string that can reach a note gives its lowest fret.
const STRINGS = [
  { name: 'E', midi: 76 },
  { name: 'A', midi: 69 },
  { name: 'D', midi: 62 },
  { name: 'G', midi: 55 },
];

export const LOWEST = 55; // G3, open G string
export const HIGHEST = 83; // B5, 7th fret on the E string

/** Natural notes in first position, low to high. */
export const NATURALS: Note[] = [3, 4, 5]
  .flatMap((octave) => LETTERS.map((letter): Note => ({ letter, accidental: '', octave })))
  .filter((note) => toMidi(note) >= LOWEST && toMidi(note) <= HIGHEST);

/** Where to play a note in first position, e.g. "A string, fret 2". */
export function position(note: Note): string {
  const midi = toMidi(note);
  const string = STRINGS.find((s) => s.midi <= midi);
  if (!string) throw new RangeError(`Below mandolin range: MIDI ${midi}`);
  const fret = midi - string.midi;
  return fret === 0 ? `open ${string.name} string` : `${string.name} string, fret ${fret}`;
}
