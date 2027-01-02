// Development page for tuning note detection: records a guided take to a compressed JSON file.
// It isn't part of the production build.
import type { Instrument } from '../src/instrument';
import { INSTRUMENTS } from '../src/instruments';
import { openMic } from '../src/mic';

const STEP_SECONDS = 4;

interface Step {
  text: string;
  /** The expected note, or null when there isn't a single one. */
  midi: number | null;
}

function stepsFor({ strings, lastFret }: Instrument): Step[] {
  const fromBottom = strings.toReversed();
  return [
    { text: 'Stay quiet', midi: null },
    ...fromBottom.map(({ name, midi }) => ({ text: `Open ${name} string`, midi })),
    ...fromBottom.map(({ name, midi }) => ({ text: `${name} string, fret ${lastFret}`, midi: midi + lastFret })),
    ...fromBottom.map(({ name, midi }) => ({ text: `Open ${name} string, softly`, midi })),
  ];
}

// Passes raw samples to the page.
const WORKLET = `registerProcessor('tap', class extends AudioWorkletProcessor {
  process([input]) {
    if (input[0]) this.port.postMessage(input[0].slice());
    return true;
  }
});`;

const instrumentEl = document.querySelector<HTMLSelectElement>('#instrument')!;
const stepEl = document.querySelector<HTMLHeadingElement>('#step')!;
const countEl = document.querySelector<HTMLParagraphElement>('#count')!;
const startEl = document.querySelector<HTMLButtonElement>('#start')!;
const stepsEl = document.querySelector<HTMLOListElement>('#steps')!;

let recording: AbortController | undefined;

/** Returns the saved file's name. Rejects without saving if the signal aborts. */
async function record(instrument: Instrument, signal: AbortSignal): Promise<string> {
  const stream = await openMic();
  const context = new AudioContext();
  try {
    await context.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
    const tap = new AudioWorkletNode(context, 'tap');
    const chunks: Int16Array[] = [];
    let length = 0;
    tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      chunks.push(toInt16(data));
      length += data.length;
    };
    // The worklet outputs silence, but only runs while connected.
    context.createMediaStreamSource(stream).connect(tap).connect(context.destination);

    const planned = stepsFor(instrument);
    const steps = [];
    for (const [i, step] of planned.entries()) {
      stepEl.textContent = step.text;
      steps.push({ ...step, start: length / context.sampleRate });
      const upcoming = i + 1 < planned.length ? 'Next' : 'Done';
      for (let left = STEP_SECONDS; left > 0; left--) {
        countEl.textContent = `${i + 1} of ${planned.length}. ${upcoming} in ${left}`;
        await oneSecond(signal);
      }
    }
    const audio = await toBase64(new Blob(chunks as BlobPart[]));
    const file = `flashnote-${instrument.id}.json.gz`;
    await save(file, { instrument: instrument.id, sampleRate: context.sampleRate, steps, int16: audio });
    return file;
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    await context.close();
  }
}

function oneSecond(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    setTimeout(resolve, 1000);
    signal.addEventListener('abort', () => reject(signal.reason));
  });
}

function toInt16(samples: Float32Array): Int16Array {
  return Int16Array.from(samples, (sample) => Math.max(-1, Math.min(1, sample)) * 32767);
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function save(file: string, take: object): Promise<void> {
  const json = new Blob([JSON.stringify(take)]).stream();
  const zipped = await new Response(json.pipeThrough(new CompressionStream('gzip'))).blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(zipped);
  link.download = file;
  link.click();
}

function chosenInstrument(): Instrument {
  return INSTRUMENTS.find(({ id }) => id === instrumentEl.value)!;
}

function showSteps(): void {
  stepsEl.replaceChildren(
    ...stepsFor(chosenInstrument()).map(({ text }) => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }),
  );
}

instrumentEl.append(...INSTRUMENTS.map(({ name, id }) => new Option(name, id)));
instrumentEl.addEventListener('change', showSteps);
showSteps();

startEl.addEventListener('click', async () => {
  if (recording) return recording.abort();
  recording = new AbortController();
  startEl.textContent = 'Stop recording';
  startEl.className = 'recording';
  instrumentEl.disabled = true;
  try {
    const file = await record(chosenInstrument(), recording.signal);
    stepEl.textContent = `Done. Saved ${file} to your downloads.`;
  } catch (error) {
    if (recording.signal.aborted) stepEl.textContent = 'Stopped. Nothing was saved.';
    else {
      console.error(error);
      stepEl.textContent = `Recording failed: ${error}`;
    }
  }
  recording = undefined;
  countEl.textContent = '';
  startEl.textContent = 'Start recording';
  startEl.className = '';
  instrumentEl.disabled = false;
});
