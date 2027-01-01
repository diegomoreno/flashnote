import type { Weights } from './quiz';

// Prefixed because every GitHub Pages site of one user shares the same storage.
const KEY = 'flashnote.weights';

export function loadWeights(): Weights {
  return JSON.parse(localStorage.getItem(KEY) ?? '{}');
}

export function saveWeights(weights: Weights): void {
  localStorage.setItem(KEY, JSON.stringify(weights));
}
