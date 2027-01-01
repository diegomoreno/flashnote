import { expect, test } from 'vitest';
import { NATURALS } from './mandolin';
import { noteName } from './note';
import { choices, nextNote } from './quiz';

// Both functions are random, so repeat each check.
const RUNS = 100;

test('never repeats the previous note', () => {
  for (let i = 0; i < RUNS; i++) {
    expect(nextNote(NATURALS, NATURALS[0])).not.toBe(NATURALS[0]);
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
