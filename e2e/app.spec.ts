import { expect, test, type Page } from '@playwright/test';
import { midiName, toMidi, type Letter } from '../src/note';

const next = (page: Page) => page.locator('#next');
const feedback = (page: Page) => page.locator('#feedback');

/** Opens the app and waits until it's ready to start. */
async function open(page: Page): Promise<void> {
  await page.goto('/');
  await expect(next(page)).toHaveText('Start');
}

/** How many cards the table says were answered. */
async function seen(page: Page): Promise<number> {
  const counts = await page.locator('#tracker tbody td:nth-child(2)').allTextContents();
  return counts.reduce((sum, count) => sum + Number(count), 0);
}

/** Replaces the microphone with one that the page can control: pluck(midi) and unplug(). */
async function fakeMicrophone(page: Page): Promise<void> {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const output = context.createMediaStreamDestination();
      const volume = new GainNode(context, { gain: 0 });
      volume.connect(output);
      Object.assign(window, {
        pluck(midi: number) {
          const start = context.currentTime + 0.2; // a pause first, so each pluck stands out
          const string = new OscillatorNode(context, { type: 'triangle', frequency: 440 * 2 ** ((midi - 69) / 12) });
          string.connect(volume);
          volume.gain.cancelScheduledValues(0);
          volume.gain.setValueAtTime(0, context.currentTime);
          volume.gain.setValueAtTime(0.3, start);
          volume.gain.setValueAtTime(0, start + 0.5);
          string.start(start);
          string.stop(start + 0.5);
        },
        unplug: () => output.stream.getTracks()[0].dispatchEvent(new Event('ended')),
      });
      return output.stream;
    };
  });
}

test('names the instrument', async ({ page }) => {
  await open(page);
  await expect(page).toHaveTitle('Flashnote: Mandolin');
  await expect(page.locator('header')).toContainText('Mandolin');
});

test('starts, answers and moves on with the keyboard', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('#choices button')).toHaveCount(4);
  await page.keyboard.press((await page.locator('#choices button').first().textContent())!);
  await expect(feedback(page)).toHaveClass(/correct|wrong/);
  expect(await seen(page)).toBe(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('#choices button:enabled')).toHaveCount(4);
});

for (const { set, sign, modifier, other } of [
  { set: 'Sharps', sign: '♯', modifier: 'Shift', other: 'Control' },
  { set: 'Flats', sign: '♭', modifier: 'Control', other: 'Shift' },
]) {
  test(`answers with ${modifier} for ${sign}`, async ({ page }) => {
    await page.addInitScript((name) => localStorage.setItem('flashnote.set', name), set);
    await open(page);
    await page.keyboard.press('Enter');
    await expect(feedback(page)).toHaveText('Click a note or type it. Use Shift for ♯ or Control for ♭.');
    const choice = page.locator('#choices button', { hasText: sign }).first();
    const [letter] = (await choice.textContent())!;
    await page.keyboard.press(`${other}+Key${letter}`);
    await expect(page.locator('#choices button:enabled')).toHaveCount(4);
    await page.keyboard.press(`${modifier}+Key${letter}`);
    await expect(choice).toHaveClass(/correct|wrong/);
  });
}

test('asks where to play a note in Find It', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('flashnote.set', 'G string'));
  await open(page);
  await page.getByLabel('Find It').check();
  await page.getByLabel('Show tab').check();
  await next(page).click();
  const choice = page.locator('#choices button').first();
  await expect(page.locator('#choices button', { hasText: 'G string' })).toHaveCount(4);
  const fret = page.locator('#stave text', { hasText: /\d/ });
  await expect(fret).toHaveCount(0); // it would give the answer away
  await page.keyboard.press('g'); // all four are on this string
  await expect(page.locator('#choices button:enabled')).toHaveCount(4);
  await page.keyboard.press(/\d/.exec((await choice.textContent())!)?.[0] ?? '0');
  await expect(choice).toHaveClass(/correct|wrong/);
  await expect(page.locator('#choices .correct')).toHaveCount(1);
  await expect(fret).toHaveCount(1);
  expect(await seen(page)).toBe(1);
});

test('picks an open string by its letter in Find It', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('flashnote.set', 'Open strings'));
  await open(page);
  await page.getByLabel('Find It').check();
  await next(page).click();
  await page.keyboard.press('a');
  await expect(page.locator('#choices button', { hasText: 'A string' })).toHaveClass(/correct|wrong/);
});

/** Always deals the set's lowest note, as the first choice. */
async function dealLowest(page: Page, set: string): Promise<void> {
  await page.addInitScript((name) => {
    Math.random = () => 0;
    localStorage.setItem('flashnote.set', name);
  }, set);
}

for (const keys of ['1g', 'g1']) {
  test(`narrows down places that share a fret and a string with ${keys}`, async ({ page }) => {
    await dealLowest(page, 'Sharps');
    await open(page);
    await page.getByLabel('Find It').check();
    await next(page).click();
    const buttons = page.locator('#choices button');
    await expect(buttons).toHaveText([/Fret 1 *G/, /Fret 3 *G/, /Fret 6 *G/, /Fret 1 *D/]);
    for (const key of keys) await page.keyboard.press(key);
    await expect(buttons.first()).toHaveClass('correct');
  });
}

test('takes a fret typed with Shift in Find It', async ({ page }) => {
  await dealLowest(page, 'G string');
  await open(page);
  await page.getByLabel('Find It').check();
  await next(page).click();
  // As on a French keyboard, which Playwright can't imitate.
  await page.evaluate(() =>
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '1', shiftKey: true, bubbles: true })),
  );
  await expect(page.locator('#choices button', { hasText: 'Fret 1' })).toHaveClass('wrong');
});

test('blocks browser shortcuts while Control is held after answering a flat', async ({ page }) => {
  await dealLowest(page, 'Flats');
  await open(page);
  await next(page).click();
  await page.evaluate(() => {
    const blocked: boolean[] = [];
    Object.assign(window, { blocked });
    window.addEventListener('keydown', (e) => e.key === 'd' && blocked.push(e.defaultPrevented));
  });
  await page.keyboard.down('Control');
  for (let i = 0; i < 3; i++) await page.keyboard.down('d'); // the second and third are repeats
  await expect(page.locator('#choices button', { hasText: 'D♭' })).toHaveClass('wrong');
  expect(await page.evaluate('blocked')).toEqual([true, true, true]);
});

test('makes messages bold only once there is a result', async ({ page }) => {
  await open(page);
  const message = feedback(page).locator('strong');
  await expect(message).toHaveCSS('font-weight', '600');
  await next(page).click();
  await page.locator('#choices button').first().click();
  await expect(message).toHaveCSS('font-weight', '700');
});

test('stops without counting the card', async ({ page }) => {
  await open(page);
  await next(page).click();
  await page.keyboard.press('Escape');
  await expect(next(page)).toHaveText('Start');
  await expect(page.locator('#choices button')).toHaveCount(0);
  expect(await seen(page)).toBe(0);
});

test('hears wrong and right notes in Play It', async ({ page }) => {
  await fakeMicrophone(page);
  await page.addInitScript(() => localStorage.setItem('flashnote.showAnswer', 'true'));
  await open(page);
  await page.getByLabel('Play It').check();
  await next(page).click();
  await expect(feedback(page)).toContainText('Listening');

  // The default set has no sharps or flats.
  const [letter, octave] = (await page.locator('#hint').textContent())!;
  const midi = toMidi({ letter: letter as Letter, accidental: '', octave: Number(octave) });
  const wrong = midi === 69 ? 62 : 69;
  await page.evaluate(`pluck(${wrong})`);
  await expect(feedback(page)).toContainText(`Heard ${midiName(wrong)}. Try again.`);
  await page.evaluate(`pluck(${midi})`);
  await expect(feedback(page)).toContainText('Correct!');
  // Seen, right, missed, wrong tries and time
  await expect(page.locator('#tracker tbody td')).toHaveText(['1', '1', '0', '1', /s$/]);
  await expect(feedback(page)).toContainText('Listening');
});

test("starts when the text font can't load", async ({ page }) => {
  await page.route('**/*.woff2', (route) => route.abort());
  await open(page);
  await expect(page.locator('#stave svg')).toBeVisible();
});

test('has no unfinished controls while the script loads', async ({ page }) => {
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/');
  await expect(next(page)).toBeHidden();
  await expect(page.locator('#stop')).toBeHidden();
  await expect(page.locator('#hear')).toBeDisabled();
});

test('keeps the app name in place once the script loads', async ({ page }) => {
  const title = page.getByRole('heading', { name: 'Flashnote' });
  await page.route('**/*.js', (route) => route.abort());
  await page.goto('/');
  const before = await title.boundingBox();
  await page.unroute('**/*.js');
  await open(page);
  expect(await title.boundingBox()).toEqual(before);
});

test('keeps the results of two open tabs', async ({ page, context }) => {
  const other = await context.newPage();
  await open(page);
  await open(other);
  for (const tab of [page, other]) {
    await tab.bringToFront();
    await next(tab).click();
    await tab.locator('#choices button').first().click();
  }
  expect(await seen(other)).toBe(2);
});

test('keeps separate results for each mode', async ({ page }) => {
  await open(page);
  const tracker = page.locator('#tracker');
  await next(page).click();
  await page.locator('#choices button').first().click();
  await expect(tracker.getByRole('heading')).toHaveText('Your notes: Name It');
  await expect(tracker.getByText('Wrong tries', { exact: true })).toBeHidden();

  await page.getByLabel('Find It').check();
  await expect(tracker).toBeHidden();
  await page.locator('#choices button').first().click();
  await expect(tracker.getByRole('heading')).toHaveText('Your notes: Find It');
  expect(await seen(page)).toBe(1);

  page.on('dialog', (dialog) => {
    expect(dialog.message()).toContain('your Find It results');
    void dialog.accept();
  });
  await page.locator('#reset').click();
  await expect(tracker).toBeHidden();
  await page.getByLabel('Name It').check();
  await expect(tracker).toBeVisible();
  expect(await seen(page)).toBe(1);
});

test('stops when the settings open', async ({ page }) => {
  await open(page);
  await next(page).click();
  await page.locator('#menu').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#settings')).toBeHidden();
  await expect(next(page)).toHaveText('Start');
  await expect(page.locator('#choices button')).toHaveCount(0);
  await expect(page.locator('#menu')).not.toBeFocused(); // cleared just after the settings close
  await page.keyboard.press('Enter');
  await expect(page.locator('#choices button')).toHaveCount(4);
});

test('selects the mode it uses after going back to the page', async ({ page }) => {
  await open(page);
  await page.getByLabel('Play It').check();
  await page.goto('about:blank');
  await page.goBack();
  await expect(next(page)).toHaveText('Start');
  await next(page).click();
  await expect(page.locator('#choices button')).toHaveCount(4);
  await expect(page.getByLabel('Name It')).toBeChecked();
});

test('says when the microphone is unplugged', async ({ page }) => {
  await fakeMicrophone(page);
  await open(page);
  await page.getByLabel('Play It').check();
  await next(page).click();
  await expect(feedback(page)).toContainText('Listening');
  await page.evaluate('unplug()');
  await expect(feedback(page)).toContainText('Microphone disconnected.');
});

test('plays sound again after the browser suspends it', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = AudioContext;
    window.AudioContext = class extends Original {
      constructor() {
        super();
        Object.assign(window, { audio: this });
      }
    };
  });
  await open(page);
  await next(page).click();
  await page.locator('#hear').click();
  await page.evaluate('audio.suspend()');
  expect(await page.evaluate('audio.state')).toBe('suspended');
  await page.locator('#hear').click();
  await expect.poll(() => page.evaluate('audio.state')).toBe('running');
});

for (const progress of ['{}', 'not JSON']) {
  test(`starts with unusable saved data: ${progress}`, async ({ page }) => {
    await page.addInitScript((saved) => {
      localStorage.setItem('flashnote.theme', 'unknown');
      localStorage.setItem('flashnote.progress.choice', saved);
    }, progress);
    await open(page);
    await expect(page.locator('#theme [value=system]')).toBeChecked();
  });
}

test('keeps progress saved without a version, and adds one', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    const results = { A4: { right: 2, missed: 1, wrongTries: 0, times: [1, 2] } };
    localStorage.setItem('flashnote.progress.choice', JSON.stringify({ weights: {}, results, pace: [] }));
  });
  await page.reload();
  await expect(next(page)).toHaveText('Start');
  expect(await seen(page)).toBe(3);
  await next(page).click();
  await page.locator('#choices button').first().click();
  expect(await seen(page)).toBe(4);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('flashnote.progress.choice')!).version)).toBe(1);
});

test('shows the answer in Play It with S', async ({ page }) => {
  await fakeMicrophone(page);
  await open(page);
  await page.getByLabel('Play It').check();
  await expect(page.locator('#autoplay-option')).toBeHidden();
  await next(page).click();
  await expect(feedback(page)).toContainText('Listening');
  for (const key of 'ABCDEFG') await page.keyboard.press(key);
  await expect(feedback(page)).toContainText('Listening');
  await page.keyboard.press('s');
  await expect(feedback(page)).toContainText('Answer:');
  // Switching modes mid-practice swaps the controls.
  await page.getByLabel('Name It').check();
  await expect(page.locator('#choices button')).toHaveCount(4);
  await expect(page.locator('#autoplay-option')).toBeVisible();
  await page.getByLabel('Play It').check();
  await expect(feedback(page)).toContainText('Listening');
});

test('works when the browser blocks storage', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Access is denied for this document.', 'SecurityError');
      },
    });
  });
  await open(page);
  await next(page).click();
  await page.locator('#choices button').first().click();
  expect(await seen(page)).toBe(1);
  expect(errors).toEqual([]);
});

// The narrowest phones, and just above the width where the buttons lose their icon and key hints.
for (const width of [320, 353]) {
  test(`fits the buttons on a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await open(page);
    await expect(page.locator('#set')).toHaveText('Natural notes'); // the longest name
    const right = (selector: string) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().right);
    expect(await right('#menu')).toBeLessThanOrEqual(width - 16); // the page's padding
    expect(await right('#hear')).toBeLessThanOrEqual(await right('#options'));
    await page.getByLabel('Find It').check();
    await next(page).click();
    await page.locator('#choices button').first().click();
    const answer = page.locator('#choices .correct');
    expect(await answer.evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])).toEqual(
      [0, 0],
    );
  });
}

test('changes the practice set and remembers it', async ({ page }) => {
  await open(page);
  await page.locator('#menu').click();
  await page.getByRole('button', { name: 'Key of G' }).click();
  await expect(page.locator('#settings')).toBeHidden();
  await expect(page.locator('#set')).toHaveText('Key of G');
  await page.keyboard.press('Enter');
  await expect(page.locator('#choices button', { hasText: '♯' })).not.toHaveCount(0);

  await page.reload();
  await expect(next(page)).toHaveText('Start');
  await page.getByRole('button', { name: 'Settings: Key of G' }).click();
  await expect(page.locator('#sets [aria-pressed=true]')).toHaveText('Key of G');
});

test('credits the music font in the settings', async ({ page }) => {
  await open(page);
  await page.locator('#menu').click();
  const href = await page.getByRole('link', { name: 'Bravura font' }).getAttribute('href');
  const license = await page.request.get(new URL(href!, page.url()).href);
  expect(await license.text()).toContain('SIL OPEN FONT LICENSE');
});

test('changes the theme and remembers it', async ({ page }) => {
  await open(page);
  await page.locator('#menu').click();
  await page.getByLabel('Dark').check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(next(page)).toHaveText('Start');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#theme [value=dark]')).toBeChecked();
});
