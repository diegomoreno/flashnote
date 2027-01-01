// Development page for tuning note detection: records a guided take to a JSON file.
// It isn't part of the production build, which only includes index.html.
import { openMic } from '../src/mic';

const STEP_SECONDS = 4;

// `midi` is the expected note, or null when there isn't a single one.
const STEPS: { text: string; midi: number | null }[] = [
  { text: 'Stay quiet', midi: null },
  { text: 'Pluck the open G string once, let it ring', midi: 55 },
  { text: 'Pluck the open D string once', midi: 62 },
  { text: 'Pluck the open A string once', midi: 69 },
  { text: 'Pluck the open E string once', midi: 76 },
  { text: 'G string, fret 2', midi: 57 },
  { text: 'A string, fret 3', midi: 72 },
  { text: 'E string, fret 7', midi: 83 },
  { text: 'Open A string, softly', midi: 69 },
  { text: 'Open G, D, A, E, one after another, without muting', midi: null },
];

// Passes raw samples to the page.
const WORKLET = `registerProcessor('tap', class extends AudioWorkletProcessor {
  process([input]) {
    if (input[0]) this.port.postMessage(input[0].slice());
    return true;
  }
});`;

const stepEl = document.querySelector<HTMLHeadingElement>('#step')!;
const countEl = document.querySelector<HTMLParagraphElement>('#count')!;
const startEl = document.querySelector<HTMLButtonElement>('#start')!;

async function record(): Promise<void> {
  const stream = await openMic();
  const context = new AudioContext();
  try {
    await context.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
    const tap = new AudioWorkletNode(context, 'tap');
    const chunks: Float32Array[] = [];
    let length = 0;
    tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
      chunks.push(data);
      length += data.length;
    };
    // The worklet outputs silence, but only runs while connected.
    context.createMediaStreamSource(stream).connect(tap).connect(context.destination);

    const steps = [];
    for (const [i, step] of STEPS.entries()) {
      stepEl.textContent = step.text;
      countEl.textContent = `${i + 1} of ${STEPS.length}`;
      steps.push({ ...step, start: length / context.sampleRate });
      await new Promise((resolve) => setTimeout(resolve, STEP_SECONDS * 1000));
    }
    const audio = await toBase64(new Blob(chunks as BlobPart[]));
    const settings = stream.getAudioTracks().map((track) => ({ label: track.label, ...track.getSettings() }));
    save({ sampleRate: context.sampleRate, settings, steps, float32: audio });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    await context.close();
  }
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function save(take: object): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(take)], { type: 'application/json' }));
  link.download = 'flashnote-recording.json';
  link.click();
}

startEl.addEventListener('click', async () => {
  startEl.disabled = true;
  try {
    await record();
    stepEl.textContent = 'Done. Saved flashnote-recording.json to your downloads.';
  } catch (error) {
    console.error(error);
    stepEl.textContent = `Recording failed: ${error}`;
  }
  countEl.textContent = '';
  startEl.disabled = false;
});
