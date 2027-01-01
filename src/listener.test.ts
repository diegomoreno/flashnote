import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { mandolin } from './instruments/mandolin';
import { createListener } from './listener';
import { listen } from './mic';

vi.mock('./mic', () => ({ listen: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A listener whose microphone is granted or refused by the given promise. */
function setUp(permission: Promise<void>) {
  let pluck = (_midi: number): void => {};
  let unplug = (): void => {};
  vi.mocked(listen).mockImplementation((_instrument, _signal, onMidi, onLost) => {
    pluck = onMidi;
    unplug = onLost;
    return permission;
  });
  const heard: number[] = [];
  const statuses: string[] = [];
  const listener = createListener(
    mandolin,
    (midi) => heard.push(midi),
    () => statuses.push(listener.state.status),
  );
  return { listener, heard, statuses, pluck: (midi: number) => pluck(midi), unplug: () => unplug() };
}

test('ignores the microphone until the last sound ends', async () => {
  const { listener, heard, statuses, pluck } = setUp(Promise.resolve());
  expect(await listener.start()).toBe(true);
  pluck(55);
  listener.ignoreFor(1000);
  vi.advanceTimersByTime(600);
  listener.ignoreFor(1000);
  vi.advanceTimersByTime(600);
  pluck(62);
  vi.advanceTimersByTime(400);
  pluck(69);
  expect(heard).toEqual([55, 69]);
  expect(statuses).toEqual(['waiting', 'listening', 'playing', 'playing', 'listening']);
});

test('ignores a sound that began before the microphone started', async () => {
  const { listener, heard, statuses, pluck } = setUp(Promise.resolve());
  listener.ignoreFor(1000);
  vi.advanceTimersByTime(400);
  await listener.start();
  pluck(55);
  vi.advanceTimersByTime(600);
  pluck(62);
  expect(heard).toEqual([62]);
  expect(statuses).toEqual(['waiting', 'playing', 'listening']);
});

test('keeps the reason the microphone failed', async () => {
  const { listener } = setUp(Promise.reject(new DOMException('', 'NotAllowedError')));
  expect(await listener.start()).toBe(false);
  listener.ignoreFor(1000);
  expect(listener.state).toMatchObject({ status: 'failed', problem: expect.stringContaining('blocked') });
});

test('stays off if stopped while waiting for permission', async () => {
  let grant = (): void => {};
  const { listener, statuses } = setUp(new Promise((resolve) => (grant = resolve)));
  const started = listener.start();
  listener.stop();
  grant();
  expect(await started).toBe(false);
  expect(listener.state.status).toBe('off');
  expect(statuses).toEqual(['waiting']);
});

test('reports a lost microphone, even while a note plays', async () => {
  const { listener, statuses, unplug } = setUp(Promise.resolve());
  await listener.start();
  listener.ignoreFor(1000);
  unplug();
  vi.advanceTimersByTime(1000);
  expect(listener.state).toMatchObject({ status: 'failed', problem: expect.stringContaining('disconnected') });
  expect(statuses).toEqual(['waiting', 'listening', 'playing', 'failed']);
});
