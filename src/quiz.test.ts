import { expect, test, vi } from 'vitest';
import { mandolin } from './instruments/mandolin';
import { place } from './instrument';
import { fullName, noteName } from './note';
import { updateWeights } from './progress';
import { choices, keyChoices, nextNote, placeChoices } from './quiz';
import { noteSets } from './sets';

const SETS = noteSets(mandolin);
const NATURALS = SETS['Natural notes'].notes;

// The quiz is random, so repeat each check.
const RUNS = 100;

test('never repeats the previous note', () => {
  for (let i = 0; i < RUNS; i++) {
    expect(nextNote(NATURALS, {}, NATURALS[0])).not.toBe(NATURALS[0]);
  }
});

test('offers four different names with the same accidental, including the answer', () => {
  for (const note of mandolin.notes) {
    for (let i = 0; i < RUNS; i++) {
      const names = choices(note);
      expect(new Set(names).size).toBe(4);
      expect(names).toContain(noteName(note));
      for (const name of names) expect(name.slice(1)).toBe(note.accidental);
    }
  }
});

test('a missed note comes up four times as often', () => {
  const [previous, missed] = NATURALS;
  const weights = updateWeights({}, missed, 'missed');
  const total = 4 + 15; // the missed note plus the others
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

test('offers only naturals and sharps in a key', () => {
  for (const { key, notes } of Object.values(SETS)) {
    if (!key) continue;
    for (const note of notes) {
      for (let i = 0; i < RUNS; i++) {
        const names = keyChoices(note);
        expect(new Set(names).size).toBe(4);
        expect(names).toContain(noteName(note));
        expect(names).toContain(note.letter);
        if (!'EB'.includes(note.letter)) expect(names).toContain(`${note.letter}#`);
        expect(names.join('')).not.toContain('b');
      }
    }
  }
});

test('offers four places at different pitches, including the answer', () => {
  for (const set of Object.values(SETS)) {
    for (const note of set.notes) {
      for (let i = 0; i < RUNS; i++) {
        const places = placeChoices(mandolin, note, set);
        const pitches = places.map(({ line, fret }) => mandolin.strings[line - 1].midi + fret);
        expect(new Set(pitches).size).toBe(4);
        expect(places).toContainEqual(place(mandolin, note, set.string));
        if (set.string) expect(new Set(places.map(({ string }) => string))).toEqual(new Set([set.string]));
      }
    }
  }
});
