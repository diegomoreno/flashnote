import { PitchDetector } from 'pitchy';
import { HIGHEST, LOWEST } from './mandolin';

// Samples per reading: about 9 cycles of the mandolin's lowest note, G3, at 48 kHz.
export const FRAME_SIZE = 2048;

// Tuned by replaying a real mandolin recorded with record.html.
const MIN_CLARITY = 0.9;
const MIN_VOLUME = 0.003; // RMS amplitude, where 1 is full scale
const OCTAVE_STRICTNESS = 0.95; // pitchy's default, 0.9, often hears the G string an octave high
const HOLD_MS = 100; // skips the unstable start of a pluck

const detector = PitchDetector.forFloat32Array(FRAME_SIZE);
detector.minVolumeAbsolute = MIN_VOLUME;
detector.clarityThreshold = OCTAVE_STRICTNESS;

/** The mandolin note in one frame of audio as a MIDI number, or undefined if none is clear. */
export function detectMidi(frame: Float32Array, sampleRate: number): number | undefined {
  const [hz, clarity] = detector.findPitch(frame, sampleRate);
  if (clarity < MIN_CLARITY) return undefined;
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  // Room rumble and several strings ringing together read as very low notes.
  return midi >= LOWEST && midi <= HIGHEST ? midi : undefined;
}

/** Returns a filter that passes a note through only once it has held steady. Times are in ms. */
export function createHold(): (midi: number | undefined, time: number) => number | undefined {
  let current: number | undefined;
  let since = 0;
  return (midi, time) => {
    if (midi !== current) {
      current = midi;
      since = time;
    }
    return time - since >= HOLD_MS ? current : undefined;
  };
}

export function openMic(): Promise<MediaStream> {
  // Browser voice processing distorts plucked notes, so turn it off.
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}

/** Reports each steady note heard until the signal aborts. Rejects if the microphone can't be used. */
export async function listen(signal: AbortSignal, onMidi: (midi: number) => void): Promise<void> {
  const stream = await openMic();
  const context = new AudioContext();
  const analyser = new AnalyserNode(context, { fftSize: FRAME_SIZE });
  context.createMediaStreamSource(stream).connect(analyser);

  const frame = new Float32Array(FRAME_SIZE);
  const hold = createHold();
  function read(): void {
    if (signal.aborted) {
      stream.getTracks().forEach((track) => track.stop());
      context.close();
      return;
    }
    analyser.getFloatTimeDomainData(frame);
    const midi = hold(detectMidi(frame, context.sampleRate), performance.now());
    if (midi !== undefined) onMidi(midi);
    requestAnimationFrame(read);
  }
  read();
}
