import { NO_PROGRESS, type Progress } from './progress';

// Prefixed because every GitHub Pages site of one user shares the same storage.
const PROGRESS_KEY = 'flashnote.progress';
const SET_KEY = 'flashnote.set';
const TAB_KEY = 'flashnote.tab';
const AUTOPLAY_KEY = 'flashnote.autoplay';
const THEME_KEY = 'flashnote.theme'; // also read in index.html
const SHOW_ANSWER_KEY = 'flashnote.showAnswer';

export function loadProgress(): Progress {
  try {
    return { ...NO_PROGRESS, ...JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}') };
  } catch {
    return NO_PROGRESS; // not valid JSON
  }
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

/** The name of the chosen note set, if one was saved. */
export function loadSet(): string | null {
  return localStorage.getItem(SET_KEY);
}

export function saveSet(name: string): void {
  localStorage.setItem(SET_KEY, name);
}

export function loadShowTab(): boolean {
  return localStorage.getItem(TAB_KEY) === 'true';
}

export function saveShowTab(show: boolean): void {
  localStorage.setItem(TAB_KEY, String(show));
}

/** On unless it was turned off. */
export function loadAutoplay(): boolean {
  return localStorage.getItem(AUTOPLAY_KEY) !== 'false';
}

export function saveAutoplay(play: boolean): void {
  localStorage.setItem(AUTOPLAY_KEY, String(play));
}

/** The chosen theme: system, light or dark. */
export function loadTheme(): string {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function saveTheme(theme: string): void {
  localStorage.setItem(THEME_KEY, theme);
}

/** Testing aid that's only set from the browser console. See the README. */
export function loadShowAnswer(): boolean {
  return localStorage.getItem(SHOW_ANSWER_KEY) === 'true';
}
