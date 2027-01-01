import { NATURALS, position } from './mandolin';
import { noteName, type Note } from './note';
import { choices, nextNote } from './quiz';
import { drawNote } from './stave';

const staveEl = document.querySelector<HTMLDivElement>('#stave')!;
const choicesEl = document.querySelector<HTMLDivElement>('#choices')!;
const feedbackEl = document.querySelector<HTMLParagraphElement>('#feedback')!;
const scoreEl = document.querySelector<HTMLParagraphElement>('#score')!;
const nextEl = document.querySelector<HTMLButtonElement>('#next')!;

let note: Note;
let correct = 0;
let total = 0;

function showCard(): void {
  note = nextNote(NATURALS, note);
  drawNote(staveEl, note);
  feedbackEl.textContent = '';
  nextEl.hidden = true;
  choicesEl.replaceChildren(
    ...choices(note).map((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = name;
      button.addEventListener('click', () => answer(name));
      return button;
    }),
  );
}

function answer(name: string): void {
  const expected = noteName(note);
  const isCorrect = name === expected;
  total++;
  if (isCorrect) correct++;

  for (const button of choicesEl.querySelectorAll('button')) {
    button.disabled = true;
    if (button.textContent === expected) button.className = 'correct';
    else if (button.textContent === name) button.className = 'wrong';
  }
  feedbackEl.textContent = `${isCorrect ? 'Correct!' : 'Not quite.'} ${expected}: ${position(note)}`;
  scoreEl.textContent = `${correct} / ${total}`;
  nextEl.hidden = false;
  nextEl.focus();
}

// Number keys 1-4 pick an answer. Enter activates the focused Next button.
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  choicesEl.querySelectorAll('button')[Number(e.key) - 1]?.click();
});

nextEl.addEventListener('click', showCard);

// VexFlow measures glyphs as it draws, so the music font has to be loaded first.
await document.fonts.load('30px Bravura');
showCard();
