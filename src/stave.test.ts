import { expect, test } from 'vitest';
import { SHARP, FLAT, WHOLE_NOTE } from './glyphs';
import { mandolin } from './instruments/mandolin';
import type { Note } from './note';
import { ledgerLines, staffY, staveSvg } from './stave';

const note = (letter: Note['letter'], accidental: Note['accidental'], octave: number): Note => ({
  letter,
  accidental,
  octave,
});

function count(svg: string, { d }: { d: string }): number {
  return svg.split(d).length - 1;
}

test('places notes half a space apart, from the top line at F5', () => {
  expect(staffY(note('F', '', 5))).toBe(32.5);
  expect(staffY(note('E', '', 5))).toBe(37.5);
  expect(staffY(note('E', '', 4))).toBe(72.5);
  expect(staffY(note('G', '', 3))).toBe(97.5);
  expect(staffY(note('B', 'b', 5))).toBe(staffY(note('B', '', 5)));
});

test('adds ledger lines only outside the staff', () => {
  const lines = (letter: Note['letter'], octave: number) => ledgerLines(staffY(note(letter, '', octave)));
  expect(lines('G', 3)).toEqual([82.5, 92.5]);
  expect(lines('A', 3)).toEqual([82.5, 92.5]);
  expect(lines('C', 4)).toEqual([82.5]);
  expect(lines('D', 4)).toEqual([]);
  expect(lines('G', 5)).toEqual([]);
  expect(lines('A', 5)).toEqual([22.5]);
  expect(lines('B', 5)).toEqual([22.5]);
});

test('draws a note with its accidental', () => {
  const sharp = staveSvg(mandolin, note('F', '#', 4), { tab: false });
  expect([count(sharp, WHOLE_NOTE), count(sharp, SHARP), count(sharp, FLAT)]).toEqual([1, 1, 0]);
  const flat = staveSvg(mandolin, note('B', 'b', 4), { tab: false });
  expect([count(flat, WHOLE_NOTE), count(flat, SHARP), count(flat, FLAT)]).toEqual([1, 0, 1]);
  const empty = staveSvg(mandolin, undefined, { tab: false });
  expect([count(empty, WHOLE_NOTE), count(empty, SHARP), count(empty, FLAT)]).toEqual([0, 0, 0]);
});

test('draws the sharps of a key in place of the accidental', () => {
  for (const [key, sharps] of [
    ['G', 1],
    ['D', 2],
    ['A', 3],
  ] as const) {
    expect(count(staveSvg(mandolin, note('F', '#', 4), { key, tab: false }), SHARP)).toBe(sharps);
  }
});

test('shows the fret on the tab', () => {
  const frets = (svg: string) => [...svg.matchAll(/>(\d+)<\/text>/g)].map((match) => match[1]);
  expect(frets(staveSvg(mandolin, note('B', '', 4), { tab: true }))).toEqual(['2']);
  expect(frets(staveSvg(mandolin, note('D', '', 4), { string: 'G', tab: true }))).toEqual(['7']);
  expect(frets(staveSvg(mandolin, note('B', '', 4), { tab: false }))).toEqual([]);
  expect(frets(staveSvg(mandolin, note('B', '', 4), { tab: true, hideFret: true }))).toEqual([]);
  expect(frets(staveSvg(mandolin, undefined, { tab: true }))).toEqual([]);
});
