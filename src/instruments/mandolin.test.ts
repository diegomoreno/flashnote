import { expect, test } from 'vitest';
import { place, position } from '../instrument';
import { fullName } from '../note';
import { noteSets } from '../sets';
import { mandolin } from './mandolin';

const SETS = noteSets(mandolin);
const NATURALS = SETS['Natural notes'].notes;

test('naturals run from G3 to B5', () => {
  expect(NATURALS).toHaveLength(17);
  expect(NATURALS[0]).toMatchObject({ letter: 'G', octave: 3 });
  expect(NATURALS.at(-1)).toMatchObject({ letter: 'B', octave: 5 });
});

test('finds the lowest frets', () => {
  expect(position(mandolin, { letter: 'D', accidental: '', octave: 4 })).toBe('open D string');
  expect(position(mandolin, { letter: 'B', accidental: '', octave: 4 })).toBe('A string, fret 2');
  expect(position(mandolin, { letter: 'B', accidental: '', octave: 5 })).toBe('E string, fret 7');
});

test('finds frets on a chosen string', () => {
  const d = { letter: 'D', accidental: '', octave: 4 } as const;
  expect(position(mandolin, d, 'G')).toBe('G string, fret 7');
  expect(position(mandolin, d, 'D')).toBe('open D string');
});

test('groups notes into sets', () => {
  const names = Object.fromEntries(
    Object.entries(SETS).map(([name, { notes }]) => [name, notes.map(fullName).join(' ')]),
  );
  expect(names).toMatchObject({
    'Open strings': 'G3 D4 A4 E5',
    'G string': 'G3 G#3 Ab3 A3 A#3 Bb3 B3 C4 C#4 Db4 D4',
    'D string': 'D4 D#4 Eb4 E4 F4 F#4 Gb4 G4 G#4 Ab4 A4',
    'A string': 'A4 A#4 Bb4 B4 C5 C#5 Db5 D5 D#5 Eb5 E5',
    'E string': 'E5 F5 F#5 Gb5 G5 G#5 Ab5 A5 A#5 Bb5 B5',
    Sharps: 'G#3 A#3 C#4 D#4 F#4 G#4 A#4 C#5 D#5 F#5 G#5 A#5',
    Flats: 'Ab3 Bb3 Db4 Eb4 Gb4 Ab4 Bb4 Db5 Eb5 Gb5 Ab5 Bb5',
    'Key of G': 'G3 A3 B3 C4 D4 E4 F#4 G4 A4 B4 C5 D5 E5 F#5 G5 A5 B5',
    'Key of D': 'G3 A3 B3 C#4 D4 E4 F#4 G4 A4 B4 C#5 D5 E5 F#5 G5 A5 B5',
    'Key of A': 'G#3 A3 B3 C#4 D4 E4 F#4 G#4 A4 B4 C#5 D5 E5 F#5 G#5 A5 B5',
  });
});

test('numbers tab lines from the top', () => {
  expect(place(mandolin, { letter: 'B', accidental: '', octave: 5 })).toMatchObject({ line: 1, fret: 7 });
  expect(place(mandolin, { letter: 'A', accidental: '', octave: 3 })).toMatchObject({ line: 4, fret: 2 });
});
