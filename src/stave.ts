import { Accidental, Formatter, Renderer, Stave, StaveNote } from 'vexflow/bravura';
import type { Note } from './note';

const WIDTH = 220;
const HEIGHT = 160;

export function drawNote(el: HTMLDivElement, note: Note): void {
  el.replaceChildren();
  const renderer = new Renderer(el, Renderer.Backends.SVG);
  renderer.resize(WIDTH, HEIGHT);
  const context = renderer.getContext();

  const stave = new Stave(10, 20, WIDTH - 20).addClef('treble');
  stave.setNoteStartX(WIDTH / 2);
  stave.setContext(context).draw();

  const staveNote = new StaveNote({
    keys: [`${note.letter}${note.accidental}/${note.octave}`],
    duration: 'w',
  });
  if (note.accidental) staveNote.addModifier(new Accidental(note.accidental));
  Formatter.FormatAndDraw(context, stave, [staveNote]);

  // Drop VexFlow's fixed size so CSS can scale the drawing.
  el.removeAttribute('style');
  const svg = el.querySelector('svg')!;
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  svg.removeAttribute('style');
}
