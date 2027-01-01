import { expect, test } from 'vitest';
import { mandolin } from './instruments/mandolin';
import { createPluckDetector, detectMidi, FRAME_SIZE } from './mic';
import { midiToHz } from './note';

const SAMPLE_RATE = 48000;

/** A pair of slightly detuned strings with overtones, like one mandolin course. */
function course(midi: number, volume = 0.1): Float32Array {
  const hz = midiToHz(midi);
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
  for (let midi = 55; midi <= 83; midi++) expect(detectMidi(mandolin, course(midi), SAMPLE_RATE)).toBe(midi);
});

test('ignores quiet sound and noise', () => {
  expect(detectMidi(mandolin, course(69, 0.001), SAMPLE_RATE)).toBeUndefined();
  const noise = Float32Array.from({ length: FRAME_SIZE }, () => Math.random() - 0.5);
  expect(detectMidi(mandolin, noise, SAMPLE_RATE)).toBeUndefined();
});

test('ignores sounds below the mandolin', () => {
  expect(detectMidi(mandolin, course(43), SAMPLE_RATE)).toBeUndefined();
});

/** The notes detected, at 60 frames a second, while each [note, volume] sounds for half a second. */
function play(...sounds: [midi: number, volume: number][]): number[] {
  const detectPluck = createPluckDetector(mandolin);
  const heard: number[] = [];
  sounds.forEach(([midi, volume], i) => {
    const frame = course(midi, volume);
    for (let f = 0; f < 30; f++) {
      const note = detectPluck(frame, SAMPLE_RATE, ((i * 30 + f) * 1000) / 60);
      if (note !== undefined) heard.push(note);
    }
  });
  return heard;
}

test('reports each pluck once', () => {
  expect(play([69, 0], [69, 0.1], [69, 0.02], [69, 0.1], [62, 0.01], [62, 0.1])).toEqual([69, 69, 62]);
});

test('ignores a note that fades in from ringing', () => {
  expect(play([69, 0], [69, 0.1], [62, 0.05])).toEqual([69]);
});
