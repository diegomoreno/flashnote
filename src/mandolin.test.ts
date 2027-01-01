import { expect, test } from 'vitest';
import { NATURALS, position } from './mandolin';

test('naturals run from G3 to B5', () => {
  expect(NATURALS).toHaveLength(17);
  expect(NATURALS[0]).toMatchObject({ letter: 'G', octave: 3 });
  expect(NATURALS.at(-1)).toMatchObject({ letter: 'B', octave: 5 });
});

test('finds first-position frets', () => {
  expect(position({ letter: 'D', accidental: '', octave: 4 })).toBe('open D string');
  expect(position({ letter: 'B', accidental: '', octave: 4 })).toBe('A string, fret 2');
  expect(position({ letter: 'B', accidental: '', octave: 5 })).toBe('E string, fret 7');
});
