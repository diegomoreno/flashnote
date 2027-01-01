import { FLAT, G_CLEF, SHARP, WHOLE_NOTE, type Glyph } from './glyphs';
import { place, type Instrument } from './instrument';
import { LETTERS, type Note } from './note';

const WIDTH = 212.5;
const MARGIN = 3.75;
const LINE_SPACING = 10;
const TOP_LINE = 32.5;
const BOTTOM_LINE = TOP_LINE + 4 * LINE_SPACING;
const STAVE_HEIGHT = 112; // just fits Bb5 and G#3
const TAB_TOP = STAVE_HEIGHT + 5.6;
const TAB_MARGIN = 11.25; // above and below the tab lines, in total
const CLEF_X = 8.75;
const KEY_X = 45.6;
const NOTE_X = 133.75; // the note's center
const GAP = 3; // on each side of a note
const INK = 'var(--ink)';
const TAB_LINES = 'var(--line)';
const CARD = 'var(--surface)';
const LINE_WIDTH = 0.8;
const TAB_FONT = "'Bricolage Grotesque Variable', sans-serif";
const GLYPH_SCALE = LINE_SPACING / 250;

// Sharps in each major key, and the notes they sit on in written order.
const KEY_SHARPS = { G: 1, D: 2, A: 3 };
const SHARP_NOTES: Pick<Note, 'letter' | 'octave'>[] = [
  { letter: 'F', octave: 5 },
  { letter: 'C', octave: 5 },
  { letter: 'G', octave: 5 },
];

/** A major key. */
export type Key = keyof typeof KEY_SHARPS;

interface StaveOptions {
  key?: Key;
  /** The string to show on the tab. */
  string?: string;
  tab: boolean;
  /** Leaves the fret off the tab. */
  hideFret?: boolean;
}

/** Accidentals don't move the note. */
export function staffY({ letter, octave }: Pick<Note, 'letter' | 'octave'>): number {
  const stepsBelowTopLine = 7 * (5 - octave) + LETTERS.indexOf('F') - LETTERS.indexOf(letter);
  return TOP_LINE + (stepsBelowTopLine * LINE_SPACING) / 2;
}

/** From the staff outward. */
export function ledgerLines(y: number): number[] {
  const lines = [];
  for (let line = TOP_LINE - LINE_SPACING; line >= y; line -= LINE_SPACING) lines.push(line);
  for (let line = BOTTOM_LINE + LINE_SPACING; line <= y; line += LINE_SPACING) lines.push(line);
  return lines;
}

/** Draws a note, or an empty staff without one. A key signature replaces the note's accidental. */
export function drawNote(
  el: HTMLDivElement,
  instrument: Instrument,
  note: Note | undefined,
  options: StaveOptions,
): void {
  el.innerHTML = staveSvg(instrument, note, options);
}

export function staveSvg(
  instrument: Instrument,
  note: Note | undefined,
  { key, string, tab, hideFret }: StaveOptions,
): string {
  const numLines = instrument.strings.length;
  const height = STAVE_HEIGHT + (tab ? TAB_MARGIN + (numLines - 1) * LINE_SPACING : 0);
  const staffLines = [0, 1, 2, 3, 4].map((i) => TOP_LINE + i * LINE_SPACING);
  const parts = [
    lines(staffLines, MARGIN, WIDTH - MARGIN, INK),
    glyph(G_CLEF, CLEF_X, staffY({ letter: 'G', octave: 4 })),
  ];

  const sharps = key ? KEY_SHARPS[key] : 0;
  SHARP_NOTES.slice(0, sharps).forEach((sharp, i) => {
    parts.push(glyph(SHARP, KEY_X + i * (width(SHARP) + 1), staffY(sharp)));
  });

  if (note) {
    const y = staffY(note);
    const x = NOTE_X - width(WHOLE_NOTE) / 2;
    parts.push(lines(ledgerLines(y), x - GAP, x + width(WHOLE_NOTE) + GAP, INK), glyph(WHOLE_NOTE, x, y));
    if (note.accidental && !key) {
      const sign = note.accidental === '#' ? SHARP : FLAT;
      parts.push(glyph(sign, x - GAP - width(sign), y));
    }
  }

  if (tab) {
    const tabLines = instrument.strings.map((_, i) => TAB_TOP + i * LINE_SPACING);
    const middle = TAB_TOP + ((numLines - 1) * LINE_SPACING) / 2;
    parts.push(lines(tabLines, MARGIN, WIDTH - MARGIN, TAB_LINES));
    [...'TAB'].forEach((letter, i) => parts.push(text(letter, 16.25, middle + (i - 1) * LINE_SPACING + 3.75, 10.6)));
    if (note && !hideFret) {
      const { line, fret } = place(instrument, note, string);
      const y = tabLines[line - 1];
      // Hides the line behind the number.
      parts.push(`<rect x="${NOTE_X - 6}" y="${y - 6}" width="12" height="12" fill="${CARD}"/>`);
      parts.push(text(String(fret), NOTE_X, y + 4, 11.9));
    }
  }

  // Sized by CSS.
  return `<svg viewBox="0 0 ${WIDTH} ${height}" fill="${INK}">${parts.join('')}</svg>`;
}

function width(glyph: Glyph): number {
  return glyph.width * GLYPH_SCALE;
}

/** Flipped, because font units count upward. */
function glyph({ d }: Glyph, x: number, y: number): string {
  return `<path d="${d}" transform="translate(${x} ${y}) scale(${GLYPH_SCALE} ${-GLYPH_SCALE})"/>`;
}

function lines(ys: number[], from: number, to: number, stroke: string): string {
  const d = ys.map((y) => `M${from} ${y}H${to}`).join('');
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${LINE_WIDTH}"/>`;
}

/** Centered on x. */
function text(content: string, x: number, y: number, size: number): string {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="${TAB_FONT}" font-size="${size}" font-weight="bold">${content}</text>`;
}
