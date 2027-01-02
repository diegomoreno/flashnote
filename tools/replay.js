// Replays recordings made with record.html through the note detection, to check changes to mic.ts.
// Usage: npm run replay -- recording.json...
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

/** @typedef {{ text: string, midi: number | null, start: number }} Step As saved by record.ts. */

const FRAMES_PER_SECOND = 60; // as often as the app reads the microphone

const server = await createServer({
  server: { middlewareMode: true, ws: false },
  appType: 'custom',
  logLevel: 'error',
});
const { createPluckDetector, FRAME_SIZE } = await server.ssrLoadModule('/src/mic.ts');
const { INSTRUMENTS } = await server.ssrLoadModule('/src/instruments/index.ts');
const { midiName } = await server.ssrLoadModule('/src/note.ts');

for (const file of process.argv.slice(2)) {
  /** @type {{ instrument: string, sampleRate: number, steps: Step[], float32: string }} */
  const { instrument, sampleRate, steps, float32 } = JSON.parse(await readFile(file, 'utf8'));
  const samples = new Float32Array(new Uint8Array(Buffer.from(float32, 'base64')).buffer);
  /** @type {string[][]} */
  const heard = steps.map(() => []);
  const detectPluck = createPluckDetector(
    INSTRUMENTS.find((/** @type {{ id: string }} */ { id }) => id === instrument),
  );
  for (let end = FRAME_SIZE; end <= samples.length; end += sampleRate / FRAMES_PER_SECOND) {
    const last = Math.floor(end);
    const seconds = last / sampleRate;
    const midi = detectPluck(samples.subarray(last - FRAME_SIZE, last), sampleRate, seconds * 1000);
    if (midi !== undefined) heard[steps.findLastIndex((step) => step.start <= seconds)].push(midiName(midi));
  }
  console.log(file);
  console.table(
    steps.map(({ text, midi }, i) => ({
      step: text,
      expected: midi === null ? '' : midiName(midi),
      heard: heard[i].join(' '),
    })),
  );
}

await server.close();
