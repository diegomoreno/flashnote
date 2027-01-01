import { midiToHz } from './note';

const SECONDS = 1.5;
const VOLUME = 0.2;

let context: AudioContext | undefined;

/**
 * Plays a note like a plucked mandolin course: two slightly detuned strings that lose brightness as
 * they fade. Returns how long until it's silent, in ms.
 */
export function playNote(midi: number): number {
  // Created on first use, because browsers block sound until the page is clicked or a key is pressed.
  context ??= new AudioContext();
  void context.resume(); // the browser can suspend it, such as during a phone call
  const now = context.currentTime;
  const end = now + SECONDS;
  const hz = midiToHz(midi);

  const volume = new GainNode(context, { gain: 0 });
  volume.gain.linearRampToValueAtTime(VOLUME, now + 0.005);
  volume.gain.exponentialRampToValueAtTime(0.001, end);
  const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: hz * 8 });
  tone.frequency.exponentialRampToValueAtTime(hz * 2, end);
  tone.connect(volume).connect(context.destination);

  for (const detune of [-2, 2]) {
    const string = new OscillatorNode(context, { type: 'sawtooth', frequency: hz, detune });
    string.connect(tone);
    string.start(now);
    string.stop(end);
  }
  // Wireless speakers add a delay. Some browsers don't report it.
  return (SECONDS + (context.outputLatency ?? 0)) * 1000;
}
