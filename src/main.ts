import { ALL_NOTES, NOTE_SETS, place, position } from './mandolin';
import { listen } from './mic';
import { fullName, midiName, noteName, parseName, toMidi, type Note } from './note';
import {
  loadAutoplay,
  loadPace,
  loadResults,
  loadSet,
  loadShowTab,
  loadWeights,
  saveAutoplay,
  savePace,
  saveResults,
  saveSet,
  saveShowTab,
  saveWeights,
} from './progress';
import { accidentalChoices, choices, nextNote, updateResults, updateWeights } from './quiz';
import { playNote } from './sound';
import { addTime, isSlow } from './speed';
import { drawNote } from './stave';
import { drawTracker } from './tracker';

const staveEl = document.querySelector<HTMLDivElement>('#stave')!;
const choicesEl = document.querySelector<HTMLDivElement>('#choices')!;
const modesEl = document.querySelector<HTMLFieldSetElement>('#modes')!;
const setEl = document.querySelector<HTMLSelectElement>('#set')!;
const tabEl = document.querySelector<HTMLInputElement>('#tab')!;
const autoplayOptionEl = document.querySelector<HTMLLabelElement>('#autoplay-option')!;
const autoplayEl = document.querySelector<HTMLInputElement>('#autoplay')!;
const hearEl = document.querySelector<HTMLButtonElement>('#hear')!;
const typedEl = document.querySelector<HTMLFormElement>('#typed')!;
const nameEl = document.querySelector<HTMLInputElement>('#name')!;
const hintEl = document.querySelector<HTMLParagraphElement>('#hint')!;
const feedbackEl = document.querySelector<HTMLParagraphElement>('#feedback')!;
const trackerEl = document.querySelector<HTMLDetailsElement>('#tracker')!;
const resetEl = document.querySelector<HTMLButtonElement>('#reset')!;
const nextEl = document.querySelector<HTMLButtonElement>('#next')!;

// Long enough to read where the note is before the next card.
const NEXT_CARD_MS = 1500;

let mode = 'choice';
let mic = new AbortController();
let listening = false;
let answered = false;
let timer = 0;
let note: Note;
let weights = loadWeights();
let results = loadResults();
let pace = loadPace();
let wrongTries = 0;
let shownAt = 0;
let deafUntil = 0; // ignores the microphone while the app itself is playing a note

function showCard(): void {
  clearTimeout(timer);
  answered = false;
  wrongTries = 0;
  shownAt = performance.now();
  note = nextNote(NOTE_SETS[setEl.value].notes, weights, note);
  drawCard();
  hintEl.textContent = mode === 'mic' && showsAnswer() ? `${fullName(note)}: ${position(note)}` : '';
  showFeedback('');
  nextEl.hidden = true;
  choicesEl.replaceChildren();
  typedEl.hidden = mode !== 'text';
  if (mode === 'text') showTyped();
  else if (mode === 'choice') showChoices();
  else if (listening) showPlaying();
}

/** Testing aid, set from the browser console with `localStorage.showAnswer = true`. */
function showsAnswer(): boolean {
  return localStorage.getItem('showAnswer') === 'true';
}

function drawCard(): void {
  drawNote(staveEl, note, {
    key: NOTE_SETS[setEl.value].key,
    tab: tabEl.checked ? place(note) : undefined,
  });
}

function showTracker(): void {
  trackerEl.hidden = Object.keys(results).length === 0;
  drawTracker(trackerEl.querySelector('tbody')!, ALL_NOTES, results);
}

function showFeedback(text: string, result: 'correct' | 'wrong' | '' = ''): void {
  feedbackEl.textContent = text;
  feedbackEl.className = result;
}

function showChoices(): void {
  const hasAccidentals = NOTE_SETS[setEl.value].notes.some((n) => n.accidental);
  showFeedback(`Click a note or press its letter.${hasAccidentals ? ' Add Shift for # or b.' : ''}`);
  const names = hasAccidentals ? accidentalChoices(note) : choices(note);
  choicesEl.replaceChildren(
    ...names.map((name) => {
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

async function startMic(): Promise<void> {
  mic = new AbortController();
  const { signal } = mic;
  showFeedback('Waiting for the microphone…');
  try {
    await listen(signal, hear);
    if (signal.aborted) return;
    listening = true;
    shownAt = performance.now(); // don't count the wait for permission
    showPlaying();
  } catch (error) {
    console.error(error);
    if (!signal.aborted) showFeedback(micProblem(error));
  }
}

function showPlaying(): void {
  showFeedback('Listening. Play the note.');
  nextEl.textContent = 'Show answer';
  nextEl.hidden = false;
}

/** Wrong notes don't count against the player: only asking for the answer does. */
function hear(midi: number): void {
  if (answered || performance.now() < deafUntil) return;
  if (midi === toMidi(note)) {
    finish(true);
    timer = setTimeout(showCard, NEXT_CARD_MS);
  } else {
    wrongTries++; // added to the tracker once answered, so it doesn't give the note away
    showFeedback(`Heard ${midiName(midi, note.accidental === 'b')}. Try again.`, 'wrong');
  }
}

function playSound(): void {
  const ms = playNote(toMidi(note));
  if (!listening) return;
  deafUntil = performance.now() + ms;
  if (answered) return;
  showFeedback('Playing the note…');
  clearTimeout(timer);
  timer = setTimeout(showPlaying, ms);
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
  for (const button of choicesEl.querySelectorAll('button')) {
    button.disabled = true;
    if (button.textContent === expected) button.className = 'correct';
    else if (button.textContent === name) button.className = 'wrong';
  }
  nameEl.className = isCorrect ? 'correct' : 'wrong';
  setTypedDisabled(true);
  finish(isCorrect);
  if (autoplayEl.checked) playSound();
  nextEl.focus();
}

/** Records the result and shows the answer. */
function finish(isCorrect: boolean): void {
  clearTimeout(timer);
  answered = true;
  const seconds = (performance.now() - shownAt) / 1000;
  const slow = isSlow(seconds, pace[mode]);
  if (isCorrect) {
    pace = { ...pace, [mode]: addTime(pace[mode], seconds) };
    savePace(pace);
  }
  weights = updateWeights(weights, note, isCorrect ? (slow ? 'slow' : 'right') : 'missed');
  saveWeights(weights);
  results = updateResults(results, note, isCorrect, wrongTries, seconds);
  saveResults(results);
  showTracker();
  const verdict = isCorrect ? 'Correct!' : mode === 'mic' ? 'Answer:' : 'Not quite.';
  showFeedback(`${verdict} ${noteName(note)}: ${position(note)}`, isCorrect ? 'correct' : 'wrong');
  nextEl.textContent = 'Next';
  nextEl.hidden = false;
}

// Enter presses Next or Show answer. T shows or hides the tab. H plays the note.
// A letter picks that choice, with Shift for its sharp or flat.
document.addEventListener('keydown', (e) => {
  if (e.target === setEl) return; // letters search the menu there
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') {
    // Focused controls already respond to Enter themselves.
    const handled = (e.target as Element).closest('button, summary');
    if (!handled && !nextEl.hidden) nextEl.click();
    return;
  }
  const key = e.key.toUpperCase();
  if (key === 'T' || key === 'H') {
    e.preventDefault(); // never part of a note name, so keep them out of the text box
    if (key === 'T') tabEl.click();
    else hearEl.click();
    return;
  }
  for (const button of choicesEl.querySelectorAll('button')) {
    const [letter, accidental] = button.textContent!;
    if (letter === key && e.shiftKey === !!accidental) return button.click();
  }
});

typedEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = parseName(nameEl.value);
  if (name) answer(name);
  else showFeedback('Type a letter from A to G, with # or b if needed.');
});

modesEl.addEventListener('change', (e) => {
  mode = (e.target as HTMLInputElement).value;
  mic.abort();
  listening = false;
  autoplayOptionEl.hidden = mode === 'mic'; // you've just played it yourself
  showCard();
  if (mode === 'mic') startMic();
});

setEl.append(...Object.keys(NOTE_SETS).map((name) => new Option(name, name, false, name === loadSet())));
setEl.addEventListener('change', () => {
  saveSet(setEl.value);
  setEl.blur(); // so letter keys answer the card again
  showCard();
});

tabEl.checked = loadShowTab();
tabEl.addEventListener('change', () => {
  saveShowTab(tabEl.checked);
  drawCard();
});

autoplayEl.checked = loadAutoplay();
autoplayEl.addEventListener('change', () => saveAutoplay(autoplayEl.checked));

hearEl.addEventListener('click', playSound);
// Keep the focus where it was, so Enter still presses Next afterward.
hearEl.addEventListener('mousedown', (e) => e.preventDefault());

resetEl.addEventListener('click', () => {
  if (!confirm("Clear the results for all notes? This can't be undone.")) return;
  results = {};
  weights = {};
  pace = {};
  savePace(pace);
  saveResults(results);
  saveWeights(weights);
  showTracker();
});

nextEl.addEventListener('click', () => {
  if (answered) showCard();
  else finish(false);
});

showTracker();

// VexFlow measures glyphs as it draws, so the music font has to be loaded first.
await document.fonts.load('30px Bravura');
showCard();
