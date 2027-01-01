import { position } from './instrument';
import { mandolin } from './instruments/mandolin';
import { createListener } from './listener';
import { ACCIDENTAL_LETTERS, fullName, midiName, noteName, parseName, toMidi, type Note } from './note';
import { NO_PROGRESS, recordAnswer, type Mode } from './progress';
import { accidentalChoices, choices, keyChoices, nextNote } from './quiz';
import { createSettings } from './settings';
import { playNote } from './sound';
import { drawNote } from './stave';
import {
  loadAutoplay,
  loadProgress,
  loadShowAnswer,
  loadShowTab,
  saveAutoplay,
  saveProgress,
  saveShowTab,
} from './storage';
import { drawTracker } from './tracker';

const instrumentEl = document.querySelector<HTMLParagraphElement>('#instrument')!;
const staveEl = document.querySelector<HTMLDivElement>('#stave')!;
const choicesEl = document.querySelector<HTMLDivElement>('#choices')!;
const modesEl = document.querySelector<HTMLFieldSetElement>('#modes')!;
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
const stopEl = document.querySelector<HTMLButtonElement>('#stop')!;

// Long enough to read the answer.
const NEXT_CARD_MS = 1500;

const ASK = 'Which note is this?';
const KEYBOARD_HELP = document.createElement('span');
KEYBOARD_HELP.innerHTML = 'Click a note or type it. Use <kbd>Shift</kbd> for # or <kbd>Control</kbd> for b.';
const hasKeyboard = matchMedia('(any-pointer: fine)');
const isWide = matchMedia('(min-width: 48rem)'); // as in style.css

const instrument = mandolin;
instrumentEl.textContent = instrument.name;
document.title += `: ${instrument.name}`;

interface AnswerMode {
  /** Shows the answer controls. */
  ask: () => void;
  /** Runs when practice starts in or switches to this mode. */
  begin?: () => void;
  /** Message for a missed note. */
  missed: string;
  autoplay: boolean;
}

const MODES: Record<Mode, AnswerMode> = {
  choice: { ask: showChoices, missed: 'Not quite.', autoplay: true },
  text: { ask: showTyped, missed: 'Not quite.', autoplay: true },
  // No autoplay, because the player has just played the note.
  mic: { ask: showPlayIt, begin: startListener, missed: 'Answer:', autoplay: false },
};

let mode: Mode = 'choice';
let running = false;
let answered = false;
let nextCardTimer = 0;
let note: Note;
let wrongTries = 0;
let shownAt = 0;

const listener = createListener(instrument, hear, showListener);
// Practice stops because the settings cover the card.
const settings = createSettings(instrument, () => running && stop(), showCard);

function start(): void {
  running = true;
  showCard();
  MODES[mode].begin?.();
}

/** Discards the card, so a break doesn't count as a slow answer. */
function stop(): void {
  running = false;
  listener.stop();
  showCard();
}

/** Shows the next note, or an empty staff while stopped. */
function showCard(): void {
  clearTimeout(nextCardTimer);
  answered = false;
  wrongTries = 0;
  shownAt = performance.now();
  if (running) note = nextNote(settings.set.notes, loadProgress().weights, note);
  drawCard();
  hearEl.disabled = !running;
  stopEl.hidden = !running;
  hintEl.textContent = '';
  showFeedback('');
  nextEl.hidden = true;
  nextEl.blur(); // so Enter can't press it once it says Show answer
  choicesEl.replaceChildren();
  typedEl.hidden = true;
  if (running) MODES[mode].ask();
  else showStart();
}

function drawCard(): void {
  const { key, string } = settings.set;
  drawNote(staveEl, instrument, running ? note : undefined, { key, string, tab: tabEl.checked });
  staveEl.ariaLabel = running ? 'A note on the treble clef' : 'An empty treble clef staff';
}

function showStart(): void {
  showFeedback('Ready when you are.');
  showNext('Start', 'Enter');
}

function showNext(text: string, key: 'Enter' | 'S'): void {
  nextEl.textContent = text;
  nextEl.ariaKeyShortcuts = key;
  nextEl.className = key === 'Enter' ? 'primary' : '';
  nextEl.hidden = false;
}

function showTracker(): void {
  const { results } = loadProgress();
  trackerEl.hidden = Object.keys(results).length === 0;
  drawTracker(trackerEl.querySelector('tbody')!, instrument.notes, results);
}

type Look = '' | 'correct' | 'wrong' | 'mic' | 'mic heard' | 'mic failed';

function showFeedback(text: string | Node, look: Look = '', details = ''): void {
  const message = document.createElement('span');
  const lead = document.createElement('strong');
  lead.append(text);
  message.append(lead, ` ${details}`);
  feedbackEl.replaceChildren(message);
  feedbackEl.className = look;
}

function showChoices(): void {
  const { key, notes } = settings.set;
  const hasAccidentals = notes.some((n) => n.accidental);
  const names = key ? keyChoices(note) : hasAccidentals ? accidentalChoices(note) : choices(note);
  showFeedback(hasKeyboard.matches ? KEYBOARD_HELP : ASK);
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
  typedEl.hidden = false;
  showFeedback(ASK);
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

function showPlayIt(): void {
  if (loadShowAnswer()) hintEl.textContent = `${fullName(note)}: ${position(instrument, note, settings.set.string)}`;
  showListener();
}

async function startListener(): Promise<void> {
  if (await listener.start()) shownAt = performance.now(); // don't count the wait for permission
}

function showListener(): void {
  if (answered) return;
  const { state } = listener;
  if (state.status === 'failed') showFailure(state.problem);
  else if (state.status === 'waiting') showFeedback('Waiting for the microphone…', 'mic');
  else if (state.status === 'playing') showFeedback('Playing the note…', 'mic');
  else if (state.status === 'listening') showFeedback('Listening. Play the note.', 'mic');
  showNext('Show answer', 'S');
  nextEl.hidden = state.status !== 'listening' && state.status !== 'playing';
}

/** Shows the problem's first sentence, then what to do about it. */
function showFailure(problem: string): void {
  const [text, ...details] = problem.split(/(?<=\.) /);
  showFeedback(text, 'mic failed', details.join(' '));
}

/** Wrong notes don't count against the player: only asking for the answer does. */
function hear(midi: number): void {
  if (answered) return;
  if (midi === toMidi(note)) {
    finish(true);
    nextCardTimer = setTimeout(showCard, NEXT_CARD_MS);
  } else {
    wrongTries++; // added to the tracker once answered, so it doesn't give the note away
    showFeedback(`Heard ${midiName(midi, note.accidental === 'b')}. Try again.`, 'mic heard');
  }
}

function playSound(): void {
  listener.ignoreFor(playNote(toMidi(note)));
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

function finish(isCorrect: boolean): void {
  clearTimeout(nextCardTimer);
  answered = true;
  const seconds = (performance.now() - shownAt) / 1000;
  // Reloaded so that two open tabs don't overwrite each other's results.
  saveProgress(recordAnswer(loadProgress(), { note, mode, isCorrect, wrongTries, seconds }));
  showTracker();
  const verdict = isCorrect ? 'Correct!' : MODES[mode].missed;
  showFeedback(
    verdict,
    isCorrect ? 'correct' : 'wrong',
    `${noteName(note)}: ${position(instrument, note, settings.set.string)}`,
  );
  showNext('Next', 'Enter');
}

// Show answer has its own key, because in Play It the next card can appear just as you press Enter.
document.addEventListener('keydown', (e) => {
  if (settings.isOpen) return;
  if (e.repeat || e.metaKey || e.altKey) return;
  const key = e.key.toUpperCase();
  if (e.ctrlKey) {
    const isFlat = !e.shiftKey && ACCIDENTAL_LETTERS.b.some((letter) => letter === key);
    if (isFlat && mode === 'choice' && running && !answered) {
      e.preventDefault(); // or a flat that isn't offered could open a browser menu
      pressChoice(`${key}b`);
    }
    return;
  }
  if (e.key === 'Enter') {
    // Focused controls already respond to Enter themselves.
    const handled = (e.target as Element).closest('button, summary');
    if (!handled && (answered || !running)) {
      e.preventDefault(); // or it would also submit the newly focused text box
      nextEl.click();
    }
    return;
  }
  if (e.key === 'Escape') {
    if (running) stop();
    return;
  }
  if (key === 'S') {
    if (running && !answered && !nextEl.hidden) nextEl.click();
    return;
  }
  if (key === 'T' || key === 'H') {
    e.preventDefault(); // keep shortcuts out of the text box
    if (key === 'T') tabEl.click();
    else hearEl.click();
    return;
  }
  pressChoice(e.shiftKey ? `${key}#` : key);
});

function pressChoice(name: string): void {
  [...choicesEl.querySelectorAll('button')].find((button) => button.textContent === name)?.click();
}

typedEl.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = parseName(nameEl.value);
  if (name) answer(name);
  else showFeedback('Type a letter from A to G, with # or b if needed.');
});

modesEl.addEventListener('change', (e) => {
  mode = (e.target as HTMLInputElement).value as Mode;
  listener.stop();
  autoplayOptionEl.hidden = !MODES[mode].autoplay;
  showCard();
  if (running) MODES[mode].begin?.();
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
  saveProgress(NO_PROGRESS);
  showTracker();
});

nextEl.addEventListener('click', () => {
  if (!running) start();
  else if (answered) showCard();
  else finish(false);
});

stopEl.addEventListener('click', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) stop();
});

trackerEl.open = isWide.matches;
isWide.addEventListener('change', () => (trackerEl.open = isWide.matches));
showTracker();

showCard();
