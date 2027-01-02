import { expect, test } from 'vitest';
import { createInstrument, place, position } from './instrument';
import { fullName } from './note';
import { noteSets } from './sets';

// A guitar, to check that nothing depends on the mandolin's strings or range.
const guitar = createInstrument({
  id: 'guitar',
  name: 'Guitar',
  strings: [
    { name: 'high E', midi: 64 },
    { name: 'B', midi: 59 },
    { name: 'G', midi: 55 },
    { name: 'D', midi: 50 },
    { name: 'A', midi: 45 },
    { name: 'low E', midi: 40 },
  ],
  lastFret: 3,
});

test('works out the range and sets from the strings', () => {
  const sets = noteSets(guitar);
  const names = (set: string) => sets[set].notes.map(fullName).join(' ');
  expect(fullName(guitar.notes[0])).toBe('E2');
  expect(fullName(guitar.notes.at(-1)!)).toBe('G4');
  expect(names('Open strings')).toBe('E2 A2 D3 G3 B3 E4');
  expect(names('low E string')).toBe('E2 F2 F#2 Gb2 G2');
  expect(names('high E string')).toBe('E4 F4 F#4 Gb4 G4');
});

test('finds places on any number of strings', () => {
  const note = { letter: 'F', accidental: '#', octave: 2 } as const;
  expect(place(guitar, note)).toEqual({ string: 'low E', line: 6, fret: 2 });
  expect(position(guitar, note)).toBe('low E string, fret 2');
});
