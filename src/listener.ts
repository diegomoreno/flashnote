import type { Instrument } from './instrument';
import { listen } from './mic';

export type ListenerState =
  | { status: 'off' | 'waiting' | 'listening' | 'playing' }
  | { status: 'failed'; problem: string };

export interface Listener {
  readonly state: ListenerState;
  /** Resolves to whether the microphone started. It didn't if it failed or was stopped first. */
  start(): Promise<boolean>;
  stop(): void;
  /** Ignores the microphone for a while, even if it starts later, because the app itself is playing a note. */
  ignoreFor(ms: number): void;
}

/** Listens for plucked notes. Reports each change of state except being stopped. */
export function createListener(
  instrument: Instrument,
  onMidi: (midi: number) => void,
  onChange: () => void,
): Listener {
  let state: ListenerState = { status: 'off' };
  let mic = new AbortController();
  let timer = 0;
  let quietAt = 0; // when the app's own note ends

  function change(next: ListenerState): void {
    state = next;
    onChange();
  }

  function resume(): void {
    clearTimeout(timer);
    const ms = quietAt - performance.now();
    if (ms > 0) timer = setTimeout(() => change({ status: 'listening' }), ms);
    change({ status: ms > 0 ? 'playing' : 'listening' });
  }

  function stop(): void {
    mic.abort();
    clearTimeout(timer);
    state = { status: 'off' };
  }

  return {
    get state() {
      return state;
    },
    async start() {
      stop();
      mic = new AbortController();
      const { signal } = mic;
      change({ status: 'waiting' });
      try {
        await listen(
          instrument,
          signal,
          (midi) => {
            if (state.status === 'listening') onMidi(midi);
          },
          () => {
            stop();
            change({ status: 'failed', problem: 'Microphone disconnected. Connect it again, then press Stop and Start.' });
          },
        );
        if (signal.aborted) return false;
        resume();
        return true;
      } catch (error) {
        console.error(error);
        if (!signal.aborted) change({ status: 'failed', problem: micProblem(error) });
        return false;
      }
    },
    stop,
    ignoreFor(ms) {
      quietAt = performance.now() + ms;
      if (state.status === 'listening' || state.status === 'playing') resume();
    },
  };
}

function micProblem(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') return 'Microphone blocked. Allow it in your browser, then reload the page.';
  if (name === 'NotFoundError') return 'No microphone found.';
  return "Couldn't start the microphone.";
}
