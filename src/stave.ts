import {
  Accidental,
  Formatter,
  Renderer,
  Stave,
  StaveNote,
  TabNote,
  TabStave,
} from 'vexflow/bravura';
import type { Place } from './mandolin';
import type { Note } from './note';

const WIDTH = 220;
const STAVE_HEIGHT = 160;
const TAB_HEIGHT = 80;

/**
 * Draws a note on the treble clef. With a major key, its signature stands in for the note's
 * accidental. With a place, mandolin tab is drawn below.
 */
export function drawNote(el: HTMLDivElement, note: Note, { key, tab }: { key?: string; tab?: Place }): void {
  const height = STAVE_HEIGHT + (tab ? TAB_HEIGHT : 0);
  el.replaceChildren();
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  renderer.resize(WIDTH, height);
  const context = renderer.getContext();

  const stave = new Stave(10, 20, WIDTH - 20).addClef('treble');
  if (key) stave.addKeySignature(key);
  stave.setNoteStartX(WIDTH / 2);
  stave.setContext(context).draw();

  const staveNote = new StaveNote({
    keys: [`${note.letter}${note.accidental}/${note.octave}`],
    duration: 'w',
  });
  if (note.accidental && !key) staveNote.addModifier(new Accidental(note.accidental));
  Formatter.FormatAndDraw(context, stave, [staveNote]);

  if (tab) {
    const tabStave = new TabStave(10, STAVE_HEIGHT - 40, WIDTH - 20, { numLines: 4 }).addClef('tab');
    tabStave.setNoteStartX(WIDTH / 2);
    tabStave.setContext(context).draw();
    const tabNote = new TabNote({ positions: [{ str: tab.line, fret: tab.fret }], duration: 'w' });
    Formatter.FormatAndDraw(context, tabStave, [tabNote]);
  }

  // Drop VexFlow's fixed size so CSS can scale the drawing.
  el.removeAttribute('style');
  const svg = el.querySelector('svg')!;
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${height}`);
  svg.removeAttribute('style');
}
