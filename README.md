# Flashnote

Flash cards for learning to read the treble clef on a mandolin. A note is drawn on the staff, and you name it, find it on the fretboard or play it.

Press Start, or Enter, to begin. Each answer is timed, so press Stop, or Esc, when you take a break. The note you were on isn't counted. Opening the settings or leaving the page stops it too.

Choose how to answer above the card. Name It asks for the note's name, and Find It asks for its string and fret. Both give you four choices.

Choose Play It to answer on your mandolin. The right note moves to the next card by itself; wrong notes don't count against you, but showing the answer does.

Open the settings at the top to focus on a few notes: the open strings, one string at a time with its sharps and flats, all the sharps or flats, or the keys of G, D and A. In a key, the sharps are only shown at the start of the staff. The theme follows your system unless you choose Light or Dark there too.

Turn on Show tab, or press T, to see each note's string and fret under the staff. In Find It, the fret stays hidden until you answer. In Play It, the tab gives the answer away.

In Name It and Find It, turn on Play sound after answering to hear the note after you answer. Press H to hear it while a card is showing, in any mode. Play It ignores the microphone while the note plays, so the app can't answer its own card.

Notes you miss come up more often until you get them right three times. So do notes that take you much longer than usual. The table under the card tracks each note. Name It, Find It and Play It each keep their own results, so a note you can name but not find still comes up in Find It. All of this is remembered in your browser until you press Reset, which clears only the mode you're in.

Covers first position, G3 to B5. A note that fits on several strings is shown at its lowest fret, unless you're practicing one string. In Name It, click a note or press its letter, with Shift for its sharp or Control for its flat. In Find It, click a place or press its fret, with 0 for open, or its string's letter. If several choices share that key, the others fade, and the next key decides. Enter also presses Start and Next. In Play It, press S to show the answer.

## Develop

You need Node 24, which CI uses, or 22.12 or later in the 22 series.

```sh
npm install
npm run dev           # start the app
npm test              # run unit tests
npm run test:browser  # test the app in Chrome, which has to be installed
npm run build         # type-check and build to dist/
npm run format        # format the code, which CI checks
```

Pushing to `main` tests, builds and deploys the site to GitHub Pages. Pull requests are tested and built, but not deployed.

Before you change how the app looks, read the [style guide](STYLE_GUIDE.md).

### Add an instrument

Mandolin is the only instrument so far. Each one is described by its name, its strings and the last fret to practice, as in `src/instruments/mandolin.ts`, and listed in `src/instruments/index.ts`. `src/main.ts` chooses which one the app uses.

Some parts still assume a mandolin. Before you add another instrument, check:

- **Progress** (`src/storage.ts`): results are saved by note name, so instruments would share them.
- **Staff** (`src/stave.ts`): it's always a treble clef at true pitch, and low notes run into the tab. Guitar is written an octave higher than it sounds.
- **Tab and positions** (`src/instrument.ts`): every instrument is expected to have frets, with its strings in order of pitch. Violin, piano and high-G ukulele don't fit.
- **Practice sets** (`src/sets.ts`): the keys are always G, D and A, and `src/quiz.ts` only offers sharps in a key.
- **Shortcuts** (`src/main.ts`): Find It expects one-letter string names and frets up to 9.
- **Microphone** (`src/mic.ts`): record the real instrument and replay it to see whether the app hears the right notes, as in [Tune the note detection](#tune-the-note-detection). Notes below D3 may need a larger `FRAME_SIZE`.
- **Sound** (`src/sound.ts`): it imitates a mandolin's paired strings.

### Show the answer while testing

To see each answer in Play It mode, run this in the browser console. It applies from the next card and stays on until you turn it off.

```js
localStorage['flashnote.showAnswer'] = true
delete localStorage['flashnote.showAnswer'] // turn off
```

### Tune the note detection

Run `npm run dev`, open `/tools/record.html`, choose your instrument and follow the steps. Then replay the file to see which notes `src/mic.ts` hears in each step:

```sh
npm run replay -- ~/Downloads/flashnote-mandolin.json.gz
```

Every instrument shares the settings in `src/mic.ts`. If you change them, replay a recording of each instrument to check that it still works. `tools/recordings` has the ones made so far.

To listen to a recording, convert it to a WAV file, which is saved next to it. Do this before you add one to the repo, in case it picked up someone talking:

```sh
npm run wav -- ~/Downloads/flashnote-mandolin.json.gz
```
