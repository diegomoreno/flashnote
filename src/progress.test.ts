import { expect, test } from 'vitest';
import { mandolin } from './instruments/mandolin';
import { NO_PROGRESS, recordAnswer, updateWeights, type Answer } from './progress';
import { noteSets } from './sets';

const [g, a] = noteSets(mandolin)['Natural notes'].notes;

test('three right answers bring a missed note back to normal', () => {
  const note = g;
  let weights = updateWeights({ A4: 2 }, note, 'missed');
  expect(weights).toEqual({ A4: 2, G3: 4 });
  for (let i = 0; i < 3; i++) weights = updateWeights(weights, note, 'right');
  expect(weights).toEqual({ A4: 2 });
  expect(updateWeights(weights, note, 'right')).toEqual({ A4: 2 });
});

test('a slow answer keeps a note coming up twice as often', () => {
  const note = g;
  expect(updateWeights({}, note, 'slow')).toEqual({ G3: 2 });
  expect(updateWeights({ G3: 4 }, note, 'slow')).toEqual({ G3: 3 });
  expect(updateWeights({ G3: 2 }, note, 'slow')).toEqual({ G3: 2 });
  expect(updateWeights({ G3: 2 }, note, 'right')).toEqual({});
});

function answer(changes: Partial<Answer>): Answer {
  return { note: g, mode: 'mic', isCorrect: true, wrongTries: 0, seconds: 2, ...changes };
}

test('adds up results for each note', () => {
  let progress = recordAnswer(NO_PROGRESS, answer({ wrongTries: 2, seconds: 1.5 }));
  progress = recordAnswer(progress, answer({ isCorrect: false, wrongTries: 1, seconds: 9 }));
  progress = recordAnswer(progress, answer({ note: a }));
  expect(progress).toEqual({
    weights: { G3: 4 },
    results: {
      G3: { right: 1, missed: 1, wrongTries: 3, times: [1.5] },
      A3: { right: 1, missed: 0, wrongTries: 0, times: [2] },
    },
    pace: { mic: [1.5, 2] },
  });
});

test('judges slowness against the same mode', () => {
  const progress = { ...NO_PROGRESS, pace: { choice: [2, 2, 2, 2, 2] } };
  expect(recordAnswer(progress, answer({ mode: 'choice', seconds: 9 })).weights).toEqual({ G3: 2 });
  expect(recordAnswer(progress, answer({ mode: 'mic', seconds: 9 })).weights).toEqual({});
});
