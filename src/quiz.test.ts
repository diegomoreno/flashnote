import { expect, test, vi } from 'vitest';
import { ALL_NOTES, NATURALS } from './mandolin';
import { fullName, noteName } from './note';
import { accidentalChoices, choices, nextNote, updateResults, updateWeights } from './quiz';

// Both functions are random, so repeat each check.
const RUNS = 100;

test('never repeats the previous note', () => {
  for (let i = 0; i < RUNS; i++) {
    expect(nextNote(NATURALS, {}, NATURALS[0])).not.toBe(NATURALS[0]);
  }
});

test('offers four different names including the answer', () => {
  for (const note of NATURALS) {
    for (let i = 0; i < RUNS; i++) {
      const names = choices(note);
      expect(new Set(names).size).toBe(4);
      expect(names).toContain(noteName(note));
    }
  }
});

test('a missed note comes up four times as often', () => {
  const [previous, missed] = NATURALS;
  const weights = updateWeights({}, missed, false);
  const total = 4 + 15; // the missed note plus the 15 others that can follow
  const random = vi.spyOn(Math, 'random');
  const counts: Record<string, number> = {};
  for (let i = 0; i < total; i++) {
    random.mockReturnValue((i + 0.5) / total);
    const name = fullName(nextNote(NATURALS, weights, previous));
    counts[name] = (counts[name] ?? 0) + 1;
  }
  random.mockRestore();

  expect(counts[fullName(missed)]).toBe(4);
  expect(Object.keys(counts)).toHaveLength(16);
});

test('three right answers bring a missed note back to normal', () => {
  const note = NATURALS[0];
  let weights = updateWeights({ A4: 2 }, note, false);
  expect(weights).toEqual({ A4: 2, G3: 4 });
  for (let i = 0; i < 3; i++) weights = updateWeights(weights, note, true);
  expect(weights).toEqual({ A4: 2 });
  expect(updateWeights(weights, note, true)).toEqual({ A4: 2 });
});

test('adds up results for each note', () => {
  const [g, a] = NATURALS;
  let results = updateResults({}, g, true, 2);
  results = updateResults(results, g, false, 1);
  results = updateResults(results, a, true, 0);
  expect(results).toEqual({
    G3: { right: 1, missed: 1, wrongTries: 3 },
    A3: { right: 1, missed: 0, wrongTries: 0 },
  });
});

test('offers sharps or flats in pairs', () => {
  const sharp = { letter: 'F', accidental: '#', octave: 4 } as const;
  expect(accidentalChoices(sharp)).toEqual(['F', 'F#', 'G', 'G#']);
  const flat = { letter: 'B', accidental: 'b', octave: 4 } as const;
  expect(accidentalChoices(flat)).toEqual(['Ab', 'A', 'Bb', 'B']);

  for (const note of ALL_NOTES) {
    for (let i = 0; i < RUNS; i++) {
      const names = accidentalChoices(note);
      expect(new Set(names).size).toBe(4);
      expect(names).toContain(noteName(note));
    }
  }
});
