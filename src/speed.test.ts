import { expect, test } from 'vitest';
import { addTime, isSlow, median } from './speed';

test('finds the middle value', () => {
  expect(median([3, 1, 300])).toBe(3);
  expect(median([1, 2, 4, 300])).toBe(3);
});

test('keeps only the latest times', () => {
  expect(addTime([1, 2, 3], 4, 3)).toEqual([2, 3, 4]);
  expect(addTime(undefined, 4)).toEqual([4]);
});

test('judges slowness by recent answers', () => {
  const recent = [2, 2, 2, 2, 60];
  expect(isSlow(2.9, recent)).toBe(false);
  expect(isSlow(3.1, recent)).toBe(true);
  expect(isSlow(99, [2, 2])).toBe(false);
  expect(isSlow(99)).toBe(false);
});
