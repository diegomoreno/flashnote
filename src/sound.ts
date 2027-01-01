const SECONDS = 1.5;
const VOLUME = 0.2;

let context: AudioContext | undefined;

/** Plays a note like a plucked mandolin course: two slightly detuned strings that lose brightness as they fade. */
export function playNote(midi: number): void {
  // Created on first use, because browsers block sound until the page is clicked or a key is pressed.
  context ??= new AudioContext();
  const now = context.currentTime;
  const end = now + SECONDS;
  const hz = 440 * 2 ** ((midi - 69) / 12);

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
}
