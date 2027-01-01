import { PitchDetector } from 'pitchy';
import type { Instrument } from './instrument';
import { hzToMidi } from './note';

// Samples per reading: about 9 cycles of the mandolin's lowest note, G3, at 48 kHz.
export const FRAME_SIZE = 2048;

// Tuned by replaying a real mandolin recorded with record.html.
const MIN_CLARITY = 0.9;
const MIN_VOLUME = 0.003; // RMS amplitude, where 1 is full scale
const OCTAVE_STRICTNESS = 0.95; // pitchy's default, 0.9, often hears the G string an octave high
const HOLD_MS = 100; // skips the unstable start of a pluck

// A pluck is a jump to at least this many times the volume of a moment ago.
const PLUCK_RISE = 2;
const PLUCK_WINDOW_MS = 100;
const MIN_PLUCK_VOLUME = 0.006;

const detector = PitchDetector.forFloat32Array(FRAME_SIZE);
detector.minVolumeAbsolute = MIN_VOLUME;
detector.clarityThreshold = OCTAVE_STRICTNESS;

/** The instrument's note in one frame of audio as a MIDI number, or undefined if none is clear. */
export function detectMidi(instrument: Instrument, frame: Float32Array, sampleRate: number): number | undefined {
  const [hz, clarity] = detector.findPitch(frame, sampleRate);
  if (clarity < MIN_CLARITY) return undefined;
  const midi = hzToMidi(hz);
  // Room rumble and several strings ringing together read as very low notes.
  return midi >= instrument.lowest && midi <= instrument.highest ? midi : undefined;
}

/**
 * Returns a function that takes each frame of audio in turn and gives the note of each pluck once,
 * as soon as it's steady. Strings that are still ringing don't count again. Times are in ms.
 */
export function createPluckDetector(instrument: Instrument): (
  frame: Float32Array,
  sampleRate: number,
  time: number,
) => number | undefined {
  const recent: { time: number; volume: number }[] = [];
  let waiting = false; // plucked, but the note isn't known yet
  let current: number | undefined;
  let since = 0;

  return (frame, sampleRate, time) => {
    const volume = Math.sqrt(frame.reduce((sum, sample) => sum + sample * sample, 0) / frame.length);
    recent.push({ time, volume });
    while (recent[0].time < time - PLUCK_WINDOW_MS) recent.shift();
    const plucked = volume >= MIN_PLUCK_VOLUME && volume >= PLUCK_RISE * recent[0].volume;

    const midi = detectMidi(instrument, frame, sampleRate);
    if (plucked) waiting = true;
    if (plucked || midi !== current) {
      current = midi;
      since = time;
    }
    if (!waiting || current === undefined || time - since < HOLD_MS) return undefined;
    waiting = false;
    return current;
  };
}

export function openMic(): Promise<MediaStream> {
  // Browser voice processing distorts plucked notes, so turn it off.
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
}

/**
 * Reports the note of each pluck until the signal aborts, and if the microphone is lost before then.
 * Rejects if the microphone can't be used.
 */
export async function listen(
  instrument: Instrument,
  signal: AbortSignal,
  onMidi: (midi: number) => void,
  onLost: () => void,
): Promise<void> {
  const stream = await openMic();
  const context = new AudioContext();
  // Not left to read(), which the browser pauses while the page is hidden.
  function release(): void {
    stream.getTracks().forEach((track) => track.stop());
    context.close();
  }
  if (signal.aborted) return release();
  signal.addEventListener('abort', release);
  // Only when it's unplugged or blocked: stopping the track ourselves doesn't send this.
  stream.getAudioTracks()[0].addEventListener('ended', onLost);

  const analyser = new AnalyserNode(context, { fftSize: FRAME_SIZE });
  context.createMediaStreamSource(stream).connect(analyser);

  const frame = new Float32Array(FRAME_SIZE);
  const detectPluck = createPluckDetector(instrument);
  function read(): void {
    if (signal.aborted) return;
    analyser.getFloatTimeDomainData(frame);
    const midi = detectPluck(frame, context.sampleRate, performance.now());
    if (midi !== undefined) onMidi(midi);
    requestAnimationFrame(read);
  }
  read();
}
