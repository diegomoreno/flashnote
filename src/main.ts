import { createListener } from './listener';
import { ALL_NOTES, NOTE_SETS, SET_GROUPS, position } from './mandolin';
import { fullName, midiName, noteName, parseName, toMidi, type Note } from './note';
import { NO_PROGRESS, recordAnswer, type Mode } from './progress';
import { accidentalChoices, choices, keyChoices, nextNote } from './quiz';
import { playNote } from './sound';
import { drawNote } from './stave';
import {
  loadAutoplay,
  loadProgress,
  loadSet,
  loadShowAnswer,
  loadShowTab,
  loadTheme,
  saveAutoplay,
  saveProgress,
  saveSet,
  saveShowTab,
  saveTheme,
} from './storage';
import { drawTracker } from './tracker';

const staveEl = document.querySelector<HTMLDivElement>('#stave')!;
const choicesEl = document.querySelector<HTMLDivElement>('#choices')!;
const modesEl = document.querySelector<HTMLFieldSetElement>('#modes')!;
const menuEl = document.querySelector<HTMLButtonElement>('#menu')!;
const setEl = document.querySelector<HTMLSpanElement>('#set')!;
const settingsEl = document.querySelector<HTMLDialogElement>('#settings')!;
const setsEl = document.querySelector<HTMLFormElement>('#sets')!;
const themeEl = document.querySelector<HTMLFieldSetElement>('#theme')!;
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

// Long enough to read where the note is before the next card.
const NEXT_CARD_MS = 1500;

const ASK = 'Which note is this?';
const hasKeyboard = matchMedia('(any-pointer: fine)'); // as in style.css
const isWide = matchMedia('(min-width: 48rem)'); // as in style.css

let mode: Mode = 'choice';
let set = loadSet() ?? '';
if (!Object.hasOwn(NOTE_SETS, set)) set = Object.keys(NOTE_SETS)[0];
let running = false;
let answered = false;
let nextCardTimer = 0;
let note: Note;
let wrongTries = 0;
let shownAt = 0;

const listener = createListener(hear, showListener);

function start(): void {
  running = true;
  showCard();
  if (mode === 'mic') startListener();
}

/** Puts the card away without recording it, so a break doesn't count as a slow answer. */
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
  if (running) note = nextNote(NOTE_SETS[set].notes, loadProgress().weights, note);
  drawCard();
  hearEl.disabled = !running;
  stopEl.hidden = !running;
  hintEl.textContent = running && mode === 'mic' && loadShowAnswer() ? `${fullName(note)}: ${position(note)}` : '';
  showFeedback('');
  nextEl.hidden = true;
  nextEl.blur(); // so Enter can't press it once it says Show answer
  choicesEl.replaceChildren();
  typedEl.hidden = !running || mode !== 'text';
  if (!running) showStart();
  else if (mode === 'text') showTyped();
  else if (mode === 'choice') showChoices();
  else showListener();
}

function drawCard(): void {
  drawNote(staveEl, running ? note : undefined, { key: NOTE_SETS[set].key, tab: tabEl.checked });
  staveEl.ariaLabel = running ? 'A note on the treble clef' : 'An empty treble clef staff';
}

function showStart(): void {
  showFeedback('Ready when you are.');
  showNext('Start', 'Enter');
}

/** Shows the button for the next step, with its shortcut. */
function showNext(text: string, key: 'Enter' | 'S'): void {
  nextEl.textContent = text;
  nextEl.ariaKeyShortcuts = key;
  nextEl.className = key === 'Enter' ? 'primary' : '';
  nextEl.hidden = false;
}

function showTracker(): void {
  const { results } = loadProgress();
  trackerEl.hidden = Object.keys(results).length === 0;
  drawTracker(trackerEl.querySelector('tbody')!, ALL_NOTES, results);
}

type Look = '' | 'correct' | 'wrong' | 'mic' | 'mic heard' | 'mic failed';

/** Shows a message, with its look from style.css. Any details follow in a lighter weight. */
function showFeedback(text: string, look: Look = '', details = ''): void {
  const message = document.createElement('span');
  const lead = document.createElement('strong');
  lead.textContent = text;
  message.append(lead, ` ${details}`);
  feedbackEl.replaceChildren(message);
  feedbackEl.className = look;
}

function showSet(): void {
  setEl.textContent = set;
  menuEl.ariaLabel = `Settings: ${set}`;
  for (const button of setsEl.querySelectorAll('button')) {
    button.ariaPressed = String(button.value === set);
  }
}

function drawSets(): void {
  for (const [heading, sets] of Object.entries(SET_GROUPS)) {
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = heading;
    const buttons = Object.keys(sets).map((name) => {
      const button = document.createElement('button');
      button.value = name;
      button.textContent = name;
      return button;
    });
    section.append(title, ...buttons);
    setsEl.append(section);
  }
}

function showChoices(): void {
  const { key, notes } = NOTE_SETS[set];
  const hasAccidentals = notes.some((n) => n.accidental);
  const help = `Click a note or press its letter.${hasAccidentals ? ' Add Shift for # or b.' : ''}`;
  showFeedback(hasKeyboard.matches ? help : ASK);
  const names = key ? keyChoices(note) : hasAccidentals ? accidentalChoices(note) : choices(note);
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

async function startListener(): Promise<void> {
  if (await listener.start()) shownAt = performance.now(); // don't count the wait for permission
}

/** Shows what the microphone is doing, unless the card's answer is on screen. */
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

/** Records the result and shows the answer. */
function finish(isCorrect: boolean): void {
  clearTimeout(nextCardTimer);
  answered = true;
  const seconds = (performance.now() - shownAt) / 1000;
  // Loaded each time, so that two open tabs don't overwrite each other's results.
  saveProgress(recordAnswer(loadProgress(), { note, mode, isCorrect, wrongTries, seconds }));
  showTracker();
  const verdict = isCorrect ? 'Correct!' : mode === 'mic' ? 'Answer:' : 'Not quite.';
  showFeedback(verdict, isCorrect ? 'correct' : 'wrong', `${noteName(note)}: ${position(note)}`);
  showNext('Next', 'Enter');
}

// Enter presses Start or Next. Escape presses Stop. S presses Show answer: a separate key, because
// in Play It the next card can appear just as you press Enter. T shows or hides the tab. H plays
// the note.
// A letter picks that choice, with Shift for its sharp or flat.
document.addEventListener('keydown', (e) => {
  if (settingsEl.open) return;
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Enter') {
    // Focused controls already respond to Enter themselves.
    const handled = (e.target as Element).closest('button, summary');
    if (!handled && (answered || !running)) {
      e.preventDefault(); // or it would also submit the text box, which has just been focused
      nextEl.click();
    }
    return;
  }
  if (e.key === 'Escape') {
    if (running) stop();
    return;
  }
  const key = e.key.toUpperCase();
  if (key === 'S' && mode === 'mic') {
    if (running && !answered && !nextEl.hidden) nextEl.click();
    return;
  }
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
  mode = (e.target as HTMLInputElement).value as Mode;
  listener.stop();
  autoplayOptionEl.hidden = mode === 'mic'; // you've just played it yourself
  showCard();
  if (running && mode === 'mic') startListener();
});

drawSets();
showSet();
menuEl.addEventListener('click', () => {
  if (running) stop(); // the card is out of reach behind the settings
  settingsEl.showModal();
});
settingsEl.addEventListener('click', (e) => {
  if (e.target === settingsEl) settingsEl.close(); // clicked outside the menu
});
settingsEl.addEventListener('close', () => {
  menuEl.blur(); // so Enter presses Start
  const chosen = settingsEl.returnValue;
  if (!chosen || chosen === set) return;
  set = chosen;
  saveSet(set);
  showSet();
  showCard();
});

themeEl.querySelector<HTMLInputElement>(`[value='${loadTheme()}']`)!.checked = true;
themeEl.addEventListener('change', (e) => {
  const theme = (e.target as HTMLInputElement).value;
  document.documentElement.dataset.theme = theme; // see style.css
  saveTheme(theme);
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
  if (document.hidden && running) stop(); // nobody is looking at the card
});

// On wide screens the table is always open, without its toggle.
trackerEl.open = isWide.matches;
isWide.addEventListener('change', () => (trackerEl.open = isWide.matches));
showTracker();

// VexFlow measures text as it draws, so its fonts have to be loaded first.
// If one can't load, its fallback has to do.
await Promise.allSettled(['30px Bravura', 'bold 12px "Bricolage Grotesque Variable"'].map((font) => document.fonts.load(font)));
showCard();
