// Converts recordings made with record.html to audio files, saved next to them.
// Usage: npm run wav -- recording.json.gz...
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

const BYTES_PER_SAMPLE = 2;

for (const file of process.argv.slice(2)) {
  /** @type {{ sampleRate: number, int16: string }} */
  const { sampleRate, int16 } = JSON.parse(gunzipSync(await readFile(file)).toString());
  const samples = Buffer.from(int16, 'base64');
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(header.length - 8 + samples.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); // size of the format section
  header.writeUInt16LE(1, 20); // uncompressed
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * BYTES_PER_SAMPLE, 28);
  header.writeUInt16LE(BYTES_PER_SAMPLE, 32);
  header.writeUInt16LE(BYTES_PER_SAMPLE * 8, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples.length, 40);
  const output = `${file.replace(/\.json\.gz$/, '')}.wav`;
  await writeFile(output, Buffer.concat([header, samples]));
  console.log(output);
}
