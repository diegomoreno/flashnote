import { NATURALS, position } from './mandolin';
import { listen } from './mic';
import { midiName, noteName, parseName, type Note } from './note';
import { choices, nextNote } from './quiz';
import { drawNote } from './stave';

const staveEl = document.querySelector<HTMLDivElement>('#stave')!;
const choicesEl = document.querySelector<HTMLDivElement>('#choices')!;
const modesEl = document.querySelector<HTMLFieldSetElement>('#modes')!;
const typedEl = document.querySelector<HTMLFormElement>('#typed')!;
const nameEl = document.querySelector<HTMLInputElement>('#name')!;
const feedbackEl = document.querySelector<HTMLParagraphElement>('#feedback')!;
const scoreEl = document.querySelector<HTMLParagraphElement>('#score')!;
const nextEl = document.querySelector<HTMLButtonElement>('#next')!;

let mode = 'choice';
let mic = new AbortController();
let micStatus = '';
let note: Note;
let correct = 0;
let total = 0;

function showCard(): void {
  note = nextNote(NATURALS, note);
  drawNote(staveEl, note);
  feedbackEl.textContent = '';
  nextEl.hidden = mode !== 'mic';
  choicesEl.replaceChildren();
  typedEl.hidden = mode !== 'text';
  if (mode === 'text') showTyped();
  else if (mode === 'mic') feedbackEl.textContent = micStatus;
  else showChoices();
}

function showChoices(): void {
  feedbackEl.textContent = 'Click a note or press its letter.';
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

function showTyped(): void {
  nameEl.value = '';
  nameEl.className = '';
  setTypedDisabled(false);
  nameEl.focus();
}

function setTypedDisabled(disabled: boolean): void {
  for (const el of typedEl.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')) {
    el.disabled = disabled;
  }
}

/** Shows what the microphone hears. Playing isn't scored yet. */
async function startMic(): Promise<void> {
  mic = new AbortController();
  const { signal } = mic;
  setMicStatus('Waiting for the microphone…');
  try {
    await listen(signal, (midi) => {
      feedbackEl.textContent = `Heard: ${midiName(midi)}`;
    });
    if (!signal.aborted) setMicStatus('Listening. Play the note.');
  } catch (error) {
    console.error(error);
    if (!signal.aborted) setMicStatus(micProblem(error));
  }
}

function setMicStatus(text: string): void {
  micStatus = text;
  feedbackEl.textContent = text;
}

function micProblem(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') return 'Microphone blocked. Allow it in your browser, then reload the page.';
  if (name === 'NotFoundError') return 'No microphone found.';
  return "Couldn't start the microphone.";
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
  nameEl.className = isCorrect ? 'correct' : 'wrong';
  setTypedDisabled(true);
  feedbackEl.textContent = `${isCorrect ? 'Correct!' : 'Not quite.'} ${expected}: ${position(note)}`;
  scoreEl.textContent = `${correct} / ${total}`;
  nextEl.hidden = false;
  nextEl.focus();
}

// A letter key picks the choice with that letter. Enter activates the focused Next button.
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toUpperCase();
  for (const button of choicesEl.querySelectorAll('button')) {
    // Choices never share a letter, so "F" is enough to pick "F#".
    if (button.textContent![0] === key) return button.click();
  }
});

typedEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = parseName(nameEl.value);
  if (name) answer(name);
  else feedbackEl.textContent = 'Type a letter from A to G, with # or b if needed.';
});

modesEl.addEventListener('change', (e) => {
  mode = (e.target as HTMLInputElement).value;
  mic.abort();
  showCard();
  if (mode === 'mic') startMic();
});

nextEl.addEventListener('click', showCard);

// VexFlow measures glyphs as it draws, so the music font has to be loaded first.
await document.fonts.load('30px Bravura');
showCard();
