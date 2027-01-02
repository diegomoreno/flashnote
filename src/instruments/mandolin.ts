import { createInstrument } from '../instrument';

export const mandolin = createInstrument({
  id: 'mandolin',
  name: 'Mandolin',
  strings: [
    { name: 'E', midi: 76 },
    { name: 'A', midi: 69 },
    { name: 'D', midi: 62 },
    { name: 'G', midi: 55 },
  ],
  lastFret: 7,
});
