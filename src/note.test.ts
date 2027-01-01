import { expect, test } from 'vitest';
import { toMidi } from './note';

test('converts notes to MIDI numbers', () => {
  expect(toMidi({ letter: 'A', accidental: '', octave: 4 })).toBe(69);
  expect(toMidi({ letter: 'C', accidental: '', octave: 4 })).toBe(60);
  expect(toMidi({ letter: 'G', accidental: '#', octave: 4 })).toBe(
    toMidi({ letter: 'A', accidental: 'b', octave: 4 }),
  );
});
