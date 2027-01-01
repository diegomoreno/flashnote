import { listen } from './mic';

export type ListenerState =
  | { status: 'off' | 'waiting' | 'listening' | 'playing' }
  | { status: 'failed'; problem: string };

export interface Listener {
  readonly state: ListenerState;
  /** Resolves to whether it's now listening. It isn't if the microphone failed or was stopped first. */
  start(): Promise<boolean>;
  stop(): void;
  /** Ignores the microphone for a while, because the app itself is playing a note. */
  ignoreFor(ms: number): void;
}

/** Listens for plucked notes. Reports each change of state except being stopped. */
export function createListener(onMidi: (midi: number) => void, onChange: () => void): Listener {
  let state: ListenerState = { status: 'off' };
  let mic = new AbortController();
  let timer = 0;

  function change(next: ListenerState): void {
    state = next;
    onChange();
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
        await listen(signal, (midi) => {
          if (state.status === 'listening') onMidi(midi);
        });
        if (signal.aborted) return false;
        change({ status: 'listening' });
        return true;
      } catch (error) {
        console.error(error);
        if (!signal.aborted) change({ status: 'failed', problem: micProblem(error) });
        return false;
      }
    },
    stop,
    ignoreFor(ms) {
      if (state.status !== 'listening' && state.status !== 'playing') return;
      clearTimeout(timer);
      timer = setTimeout(() => change({ status: 'listening' }), ms);
      change({ status: 'playing' });
    },
  };
}

function micProblem(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') return 'Microphone blocked. Allow it in your browser, then reload the page.';
  if (name === 'NotFoundError') return 'No microphone found.';
  return "Couldn't start the microphone.";
}
