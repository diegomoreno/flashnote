import type { Results, Weights } from './quiz';
import type { Pace } from './speed';

// Prefixed because every GitHub Pages site of one user shares the same storage.
const WEIGHTS_KEY = 'flashnote.weights';
const RESULTS_KEY = 'flashnote.results';
const PACE_KEY = 'flashnote.pace';
const SET_KEY = 'flashnote.set';
const TAB_KEY = 'flashnote.tab';
const AUTOPLAY_KEY = 'flashnote.autoplay';

export function loadWeights(): Weights {
  return load(WEIGHTS_KEY);
}

export function saveWeights(weights: Weights): void {
  save(WEIGHTS_KEY, weights);
}

export function loadResults(): Results {
  return load(RESULTS_KEY);
}

export function saveResults(results: Results): void {
  save(RESULTS_KEY, results);
}

export function loadPace(): Pace {
  return load(PACE_KEY);
}

export function savePace(pace: Pace): void {
  save(PACE_KEY, pace);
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

function load<T>(key: string): Record<string, T> {
  return JSON.parse(localStorage.getItem(key) ?? '{}');
}

function save(key: string, value: object): void {
  localStorage.setItem(key, JSON.stringify(value));
}
