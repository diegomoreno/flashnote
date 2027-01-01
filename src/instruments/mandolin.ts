import { createInstrument } from '../instrument';

/** Covers G3, the open G string, to B5, the 7th fret on the E string. */
export const mandolin = createInstrument({
  name: 'Mandolin',
  strings: [
    { name: 'E', midi: 76 },
    { name: 'A', midi: 69 },
    { name: 'D', midi: 62 },
    { name: 'G', midi: 55 },
  ],
  lastFret: 7,
});
