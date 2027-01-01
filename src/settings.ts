import { noteSets, type Instrument, type NoteSet } from './instrument';
import { loadSet, loadTheme, saveSet, saveTheme } from './storage';

const menuEl = document.querySelector<HTMLButtonElement>('#menu')!;
const setEl = document.querySelector<HTMLSpanElement>('#set')!;
const settingsEl = document.querySelector<HTMLDialogElement>('#settings')!;
const setsEl = document.querySelector<HTMLFormElement>('#sets')!;
const themeEl = document.querySelector<HTMLFieldSetElement>('#theme')!;

export interface Settings {
  /** The chosen set of notes to practice. */
  readonly set: NoteSet;
  readonly isOpen: boolean;
}

/** Sets up the settings menu. Reports when it opens and when another set is chosen. */
export function createSettings(instrument: Instrument, onOpen: () => void, onSetChange: () => void): Settings {
  const sets = noteSets(instrument);
  let name = loadSet() ?? '';
  if (!Object.hasOwn(sets, name)) name = Object.keys(sets)[0];

  drawSets(instrument);
  showSet(name);
  menuEl.addEventListener('click', () => {
    onOpen();
    settingsEl.showModal();
  });
  settingsEl.addEventListener('click', (e) => {
    if (e.target === settingsEl) settingsEl.close(); // clicked outside the menu
  });
  settingsEl.addEventListener('close', () => {
    menuEl.blur(); // so Enter presses Start
    const chosen = settingsEl.returnValue;
    if (!chosen || chosen === name) return;
    name = chosen;
    saveSet(name);
    showSet(name);
    onSetChange();
  });

  themeEl.querySelector<HTMLInputElement>(`[value='${loadTheme()}']`)!.checked = true;
  themeEl.addEventListener('change', (e) => {
    const theme = (e.target as HTMLInputElement).value;
    document.documentElement.dataset.theme = theme; // see style.css
    saveTheme(theme);
  });

  return {
    get set() {
      return sets[name];
    },
    get isOpen() {
      return settingsEl.open;
    },
  };
}

function drawSets({ setGroups }: Instrument): void {
  for (const [heading, sets] of Object.entries(setGroups)) {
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

function showSet(name: string): void {
  setEl.textContent = name;
  menuEl.ariaLabel = `Settings: ${name}`;
  for (const button of setsEl.querySelectorAll('button')) {
    button.ariaPressed = String(button.value === name);
  }
}
