import { NO_PROGRESS, type Progress } from './progress';

// Prefixed because every GitHub Pages site of one user shares the same storage.
const PROGRESS_KEY = 'flashnote.progress';
// Raise this when the shape of Progress changes, and convert older data in loadProgress().
// Data saved before this was added has no version, and is the same as version 1.
const PROGRESS_VERSION = 1;
const SET_KEY = 'flashnote.set';
const TAB_KEY = 'flashnote.tab';
const AUTOPLAY_KEY = 'flashnote.autoplay';
const THEME_KEY = 'flashnote.theme'; // also read in index.html
const SHOW_ANSWER_KEY = 'flashnote.showAnswer';

const store = openStore();

/** Falls back to memory when the browser blocks storage, so practice still works until the page closes. */
function openStore(): Pick<Storage, 'getItem' | 'setItem'> {
  try {
    return localStorage;
  } catch {
    const items = new Map<string, string>();
    return {
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
    };
  }
}

export function loadProgress(): Progress {
  try {
    return { ...NO_PROGRESS, ...JSON.parse(store.getItem(PROGRESS_KEY) ?? '{}') };
  } catch {
    return NO_PROGRESS; // not valid JSON
  }
}

export function saveProgress(progress: Progress): void {
  store.setItem(PROGRESS_KEY, JSON.stringify({ ...progress, version: PROGRESS_VERSION }));
}

export function loadSet(): string | null {
  return store.getItem(SET_KEY);
}

export function saveSet(name: string): void {
  store.setItem(SET_KEY, name);
}

export function loadShowTab(): boolean {
  return store.getItem(TAB_KEY) === 'true';
}

export function saveShowTab(show: boolean): void {
  store.setItem(TAB_KEY, String(show));
}

/** On by default. */
export function loadAutoplay(): boolean {
  return store.getItem(AUTOPLAY_KEY) !== 'false';
}

export function saveAutoplay(play: boolean): void {
  store.setItem(AUTOPLAY_KEY, String(play));
}

export function loadTheme(): string {
  const saved = store.getItem(THEME_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function saveTheme(theme: string): void {
  store.setItem(THEME_KEY, theme);
}

/** Testing aid that's only set from the browser console. See the README. */
export function loadShowAnswer(): boolean {
  return store.getItem(SHOW_ANSWER_KEY) === 'true';
}
