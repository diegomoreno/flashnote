import { PitchDetector } from 'pitchy';

// Samples per reading: about 9 cycles of the mandolin's lowest note, G3, at 48 kHz.
export const FRAME_SIZE = 2048;

// Starting points, to be tuned against a real mandolin.
const MIN_CLARITY = 0.9;
const MIN_VOLUME = 0.003; // RMS amplitude, where 1 is full scale

const detector = PitchDetector.forFloat32Array(FRAME_SIZE);
detector.minVolumeAbsolute = MIN_VOLUME;

/** The MIDI number of the note in one frame of audio, or undefined if none is clear. */
export function detectMidi(frame: Float32Array, sampleRate: number): number | undefined {
  const [hz, clarity] = detector.findPitch(frame, sampleRate);
  return clarity >= MIN_CLARITY ? Math.round(69 + 12 * Math.log2(hz / 440)) : undefined;
}

export function openMic(): Promise<MediaStream> {
  // Browser voice processing distorts plucked notes, so turn it off.
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}

/** Reports every note heard until the signal aborts. Rejects if the microphone can't be used. */
export async function listen(signal: AbortSignal, onMidi: (midi: number) => void): Promise<void> {
  const stream = await openMic();
  const context = new AudioContext();
  const analyser = new AnalyserNode(context, { fftSize: FRAME_SIZE });
  context.createMediaStreamSource(stream).connect(analyser);

  const frame = new Float32Array(FRAME_SIZE);
  function read(): void {
    if (signal.aborted) {
      stream.getTracks().forEach((track) => track.stop());
      context.close();
      return;
    }
    analyser.getFloatTimeDomainData(frame);
    const midi = detectMidi(frame, context.sampleRate);
    if (midi !== undefined) onMidi(midi);
    requestAnimationFrame(read);
  }
  read();
}
