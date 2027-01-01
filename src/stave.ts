import {
  Accidental,
  BarlineType,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  TabStave,
  Voice,
  VoiceMode,
} from 'vexflow/bravura';
import { place, type Instrument } from './instrument';
import type { Note } from './note';

// In VexFlow's units, where staff lines are 10 apart.
const WIDTH = 212.5;
const MARGIN = 3.75;
const LINE_SPACING = 10;
const STAVE_HEIGHT = 112; // just fits Bb5 and G#3
const TAB_MARGIN = 11.25; // above and below the tab lines, in total
const NOTE_X = 133.75; // the note's center
// Colors from style.css, so the drawing follows the theme.
const INK = 'var(--ink)';
const TAB_LINES = 'var(--line)';
const CARD = 'var(--surface)';
const LINE_WIDTH = 0.8;
const TAB_FONT = "'Bricolage Grotesque Variable', sans-serif";

/**
 * Draws a note on the treble clef, or an empty staff without one. With a major key, its signature
 * stands in for the note's accidental. With tab, the instrument's tab is drawn below.
 */
export function drawNote(
  el: HTMLDivElement,
  instrument: Instrument,
  note: Note | undefined,
  { key, tab }: { key?: string; tab: boolean },
): void {
  const numLines = instrument.strings.length;
  const height = STAVE_HEIGHT + (tab ? TAB_MARGIN + (numLines - 1) * LINE_SPACING : 0);
  el.replaceChildren();
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  renderer.resize(WIDTH, height);
  const context = renderer.getContext();
  context.setFillStyle(INK).setStrokeStyle(INK).setBackgroundFillStyle(CARD);

  const options = { spacingBetweenLinesPx: LINE_SPACING, spaceAboveStaffLn: 0 };
  const stave = new Stave(MARGIN, 32.5, WIDTH - 2 * MARGIN, options).addClef('treble');
  if (key) stave.addKeySignature(key);
  drawStave(stave, INK);

  if (note) {
    const staveNote = new StaveNote({
      keys: [`${note.letter}${note.accidental}/${note.octave}`],
      duration: 'w',
    });
    staveNote.setLedgerLineStyle({ strokeStyle: INK, lineWidth: LINE_WIDTH });
    if (note.accidental && !key) staveNote.addModifier(new Accidental(note.accidental));
    const voice = new Voice().setMode(VoiceMode.SOFT).addTickable(staveNote);
    new Formatter().joinVoices([voice]).format([voice]);
    staveNote.setStave(stave);
    // Keep the note in the same place, with or without an accidental.
    const center = (staveNote.getNoteHeadBeginX() + staveNote.getNoteHeadEndX()) / 2;
    const tick = staveNote.checkTickContext();
    tick.setX(tick.getX() + NOTE_X - center);
    voice.draw(context, stave);
  }

  if (tab) {
    const tabStave = new TabStave(MARGIN, STAVE_HEIGHT + 5.6, WIDTH - 2 * MARGIN, { ...options, numLines });
    drawStave(tabStave, TAB_LINES);
    const middle = tabStave.getYForLine((numLines - 1) / 2);
    [...'TAB'].forEach((letter, i) => drawText(letter, 16.25, middle + (i - 1) * LINE_SPACING + 3.75, 10.6));
    if (note) {
      const { line, fret } = place(instrument, note);
      const y = tabStave.getYForLine(line - 1);
      context.clearRect(NOTE_X - 6, y - 6, 12, 12); // hides the line behind the number
      drawText(String(fret), NOTE_X, y + 4, 11.9);
    }
  }

  function drawStave(stave: Stave, strokeStyle: string): void {
    stave.setBegBarType(BarlineType.NONE).setEndBarType(BarlineType.NONE);
    stave.setStyle({ strokeStyle, lineWidth: LINE_WIDTH });
    stave.setContext(context).drawWithStyle();
  }

  /** Draws text centered on x. */
  function drawText(text: string, x: number, y: number, size: number): void {
    context.setFont(TAB_FONT, `${size}px`, 'bold');
    context.fillText(text, x - context.measureText(text).width / 2, y);
  }

  // Drop VexFlow's fixed size so CSS can scale the drawing.
  el.removeAttribute('style');
  const svg = el.querySelector('svg')!;
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${height}`);
  svg.removeAttribute('style');
}
