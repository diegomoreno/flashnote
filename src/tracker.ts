import { fullName, withSymbols, type Note } from './note';
import type { Results } from './progress';
import { median } from './speed';

export function drawTracker(body: HTMLTableSectionElement, notes: Note[], results: Results): void {
  body.replaceChildren();
  for (const name of notes.map(fullName)) {
    const result = results[name];
    if (!result) continue;
    const { right, missed, wrongTries, times } = result;
    const time = times.length ? `${median(times).toFixed(1)}s` : '–';
    const row = body.insertRow();
    const header = document.createElement('th');
    header.scope = 'row';
    header.textContent = withSymbols(name);
    row.append(header);
    for (const value of [right + missed, right, missed, wrongTries, time]) {
      row.insertCell().textContent = String(value);
    }
    row.cells[3].classList.toggle('has-misses', missed > 0);
  }
}
