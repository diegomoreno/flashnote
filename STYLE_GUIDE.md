# Style guide

How Flashnote looks and sounds, and what to reuse when you add to it. The values live in [`src/style.css`](src/style.css). If this page disagrees with it, the stylesheet is right, so please update this page.

## Principles

- **The note comes first.** The card is the largest thing on the page. Everything else stays quiet.
- **Color means something.** Green is right, on or chosen. Rust is missed or wrong. Don't use either as decoration.
- **Never color alone.** Pair green and rust with an icon or words.
- **Both themes, always.** Check every change in light and dark.

## Color

Use the variable, never the raw value. Each one holds its light and dark value together, in `light-dark()`.

| Variable | Light | Dark | Use |
| --- | --- | --- | --- |
| `--ground` | `#e6ede8` | `#141516` | The page |
| `--surface` | `white` | `#1f2022` | Card, buttons, settings, open table |
| `--muted` | `#cdd9d1` | `#2e3033` | Segmented controls, microphone panel, closed table |
| `--ink` | `#14211b` | `#f1f0ec` | Text, the staff, the selected segment, the Start and Next buttons |
| `--ink-soft` | `#43544b` | `#bfc0bd` | The instrument name, subheadings, table headers, notes, key hints |
| `--ink-faint` | `#55665d` | `#a0a29f` | Disabled text |
| `--line` | `#7e9187` | `#7f8280` | Borders of controls, the table header line, tab lines |
| `--line-soft` | `#dce5df` | `#313336` | Dividers |
| `--line-disabled` | `#b4c3ba` | `#46494c` | Borders of disabled controls |
| `--off` | `#6b7d74` | `#7f8280` | Switches that are off |
| `--green` | `#0b5e45` | `#0f8560` | Right answers, switches that are on, the chosen practice set |
| `--rust` | `#a33a08` | `#c4450f` | Missed answers and wrong notes, as a fill |
| `--rust-text` | `#a33a08` | `#ffa583` | Rust as text |
| `--rust-soft` | `#f8dfcf` | `#4a2119` | The microphone panel after a wrong note |
| `--backdrop` | `rgb(20 33 27 / 0.45)` | `rgb(0 0 0 / 0.6)` | Behind the open settings |

- On `--green` and `--rust`, text and icons are white in both themes.
- On `--ink`, text is `--surface`, because the two swap between themes.
- Text needs a contrast of at least 4.5:1 in both themes.

The theme follows the system unless the player picks Light or Dark in the settings, which sets `data-theme` on `<html>`.

## Type

[Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), bundled with the app, with `system-ui` as the fallback. Body text is 16px with a line height of 1.4.

| Text | Size | Weight |
| --- | --- | --- |
| Answer choices | 28px | 700 |
| String names in the answer choices | 15px | 500 |
| App name | 24px | 700 |
| Instrument name, under the app name | 15px | 400 |
| Settings headings | 22px | 700 |
| Your notes heading | 20px. On phones, 19px open and 16px closed | 700 |
| Messages | 18px | 600, or 700 for results and in the microphone panel |
| Start, Next and Show answer | 18px | 700 |
| Other buttons | 16px | 600 |
| Switch labels | 16px | 500 |
| Segments and settings subheadings | 15px | 600 |
| Notes under the table and in the settings | 15px | 400 |
| Key hints | 13px | 500 |

Write sizes in `rem`, so they follow the browser's text size. Numbers in tables use `tabular-nums`, so they line up.

## Layout

| | Phone | Wide, from 768px |
| --- | --- | --- |
| Columns | One | The card on the left, the answer on the right |
| Page padding | 16px | 32px top, 24px sides, 48px bottom |
| Gap between blocks | 14px | 24px, or 16px within the answer column |
| Settings | Sheet at the bottom | Panel in the center |
| Your notes | Closed until opened | Always open |

The content is at most 1080px wide.

**Corners** get rounder as things get bigger: 12px for small buttons, 14px for segmented controls and result messages, 16px for large buttons and the closed Your notes panel, 20px for the card and panels, 24px for the settings.

**Touch targets** are at least 44px tall. The main buttons are 56px or taller.

There are no drop shadows. Layers are told apart by their background color.

## Components

Reuse these before you make a new one.

| Component | In the code | Use |
| --- | --- | --- |
| Button | `button` | Any action. White with a border |
| Main button | `#next.primary` | The one next step. Filled with `--ink`, at most one on screen |
| Segmented control | `.segments` | Two or three choices that are always visible |
| Switch | `.switch` | A setting that applies right away |
| Choice grid | `#sets` | Choosing one of many, in the settings |
| Result | `.correct`, `.wrong` | Marks a message or choice |
| Ruled-out choice | `.ruled-out` | A choice the keys typed so far don't fit. Looks disabled, but can still be clicked |
| Microphone panel | `#feedback.mic`, with `.heard` or `.failed` | What the microphone is doing in Play It |
| Key hint | `kbd` | The shortcut for a control. Hidden on touch screens and on screens up to 352px wide, except within a message |

Build them on native elements, such as radio buttons, checkboxes, `<dialog>` and `<details>`. They bring keyboard and screen reader support with them.

Keep the browser's focus ring.

## Icons

Line icons on a 24px grid, with a 2.4px stroke and round ends. Show them at 18 to 30px.

- In the page, use an inline `<svg>` with `stroke="currentColor"` and `aria-hidden="true"`.
- For states set in CSS, add a file to [`src/icons`](src/icons). These can't follow the text color, so their color is fixed in the file.

## Staff and tab

[`src/stave.ts`](src/stave.ts) draws these as an SVG, using the same color variables. The clef, note and accidentals are outlines from the [Bravura](https://github.com/steinbergmedia/bravura) font, kept in [`src/glyphs.ts`](src/glyphs.ts).

- The staff is `--ink`. Tab lines are `--line`, so the staff stands out.
- The note is always in the same place, with or without a sharp or flat.
- Sharps and flats are written ♯ and ♭ in text. The code uses `#` and `b`, and `withSymbols()` converts them.

## Writing

- Use short, plain sentences: "Listening. Play the note."
- Say what happened, then what to do: "Heard D5. Try again."
- Be kind about mistakes: "Not quite.", never "Wrong!"
- Use sentence case. The answer modes are names, so they keep their capitals: Name It, Find It, Play It.
- Name buttons for what they do: "Show answer", "Hear it".
