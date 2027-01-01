import { expect, test } from 'vitest';
import { hzToMidi, midiName, midiToHz, parseName, toMidi } from './note';

test('converts notes to MIDI numbers', () => {
  expect(toMidi({ letter: 'A', accidental: '', octave: 4 })).toBe(69);
  expect(toMidi({ letter: 'C', accidental: '', octave: 4 })).toBe(60);
  expect(toMidi({ letter: 'G', accidental: '#', octave: 4 })).toBe(
    toMidi({ letter: 'A', accidental: 'b', octave: 4 }),
  );
});

test('reads typed note names', () => {
  expect(parseName('g')).toBe('G');
  expect(parseName(' f# ')).toBe('F#');
  expect(parseName('b')).toBe('B');
  expect(parseName('BB')).toBe('Bb');
  for (const text of ['', 'H', '#', 'G4']) expect(parseName(text)).toBeUndefined();
});

test('names MIDI numbers', () => {
  expect(midiName(55)).toBe('G3');
  expect(midiName(66)).toBe('F#4');
  expect(midiName(66, true)).toBe('Gb4');
  expect(midiName(83)).toBe('B5');
});

test('converts MIDI numbers to pitches and back', () => {
  expect(midiToHz(69)).toBe(440);
  expect(midiToHz(57)).toBe(220);
  expect(hzToMidi(445)).toBe(69);
  for (let midi = 55; midi <= 83; midi++) expect(hzToMidi(midiToHz(midi))).toBe(midi);
});
