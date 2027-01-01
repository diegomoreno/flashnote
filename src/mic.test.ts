import { expect, test } from 'vitest';
import { createHold, detectMidi, FRAME_SIZE } from './mic';

const SAMPLE_RATE = 48000;

/** A pair of slightly detuned strings with overtones, like one mandolin course. */
function course(midi: number, volume = 0.1): Float32Array {
  const hz = 440 * 2 ** ((midi - 69) / 12);
  return Float32Array.from({ length: FRAME_SIZE }, (_, i) => {
    const t = (2 * Math.PI * i) / SAMPLE_RATE;
    let sample = 0;
    for (const f of [hz, hz * 1.002]) {
      for (const overtone of [1, 2, 3, 4]) sample += Math.sin(t * f * overtone) / overtone;
    }
    return (sample * volume) / 2;
  });
}

test('hears every note from G3 to B5 in the right octave', () => {
  for (let midi = 55; midi <= 83; midi++) expect(detectMidi(course(midi), SAMPLE_RATE)).toBe(midi);
});

test('ignores quiet sound and noise', () => {
  expect(detectMidi(course(69, 0.001), SAMPLE_RATE)).toBeUndefined();
  const noise = Float32Array.from({ length: FRAME_SIZE }, () => Math.random() - 0.5);
  expect(detectMidi(noise, SAMPLE_RATE)).toBeUndefined();
});

test('ignores sounds below the mandolin', () => {
  expect(detectMidi(course(43), SAMPLE_RATE)).toBeUndefined();
});

test('waits for a note to hold steady', () => {
  const hold = createHold();
  expect(hold(67, 0)).toBeUndefined();
  expect(hold(55, 50)).toBeUndefined();
  expect(hold(55, 149)).toBeUndefined();
  expect(hold(55, 150)).toBe(55);
  expect(hold(undefined, 160)).toBeUndefined();
  expect(hold(55, 170)).toBeUndefined();
});
