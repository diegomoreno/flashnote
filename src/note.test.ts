import { expect, test } from 'vitest';
import { hzToMidi, midiName, midiToHz, parseName, toMidi } from './note';

test('converts notes to MIDI numbers', () => {
  expect(toMidi({ letter: 'A', accidental: '', octave: 4 })).toBe(69);
  expect(toMidi({ letter: 'C', accidental: '', octave: 4 })).toBe(60);
  expect(toMidi({ letter: 'G', accidental: '#', octave: 4 })).toBe(toMidi({ letter: 'A', accidental: 'b', octave: 4 }));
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
  const octave = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71];
  expect(octave.map((midi) => midiName(midi)).join(' ')).toBe('C4 C#4 D4 D#4 E4 F4 F#4 G4 G#4 A4 A#4 B4');
  expect(octave.map((midi) => midiName(midi, true)).join(' ')).toBe('C4 Db4 D4 Eb4 E4 F4 Gb4 G4 Ab4 A4 Bb4 B4');
});

test('converts MIDI numbers to pitches and back', () => {
  expect(midiToHz(69)).toBe(440);
  expect(midiToHz(57)).toBe(220);
  expect(hzToMidi(445)).toBe(69);
  for (let midi = 55; midi <= 83; midi++) expect(hzToMidi(midiToHz(midi))).toBe(midi);
});
