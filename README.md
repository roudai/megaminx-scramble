# megaminx-scramble

English | [日本語](https://github.com/roudai/megaminx-scramble/blob/main/README.ja.md)

Generate **Megaminx scrambles** — the official WCA style and the Roudai style — and get the **U face state
after a scramble** (the U face and the top row of the five side faces) in a form you can pass straight to
[megaminx-image](https://github.com/roudai/megaminx-image) to draw it. Works the same in Node.js and in the
browser.

<p>
  <img src="docs/images/wca.svg" width="160" alt="The U face after a WCA scramble">
  <img src="docs/images/roudai.svg" width="160" alt="The U face after a Roudai scramble">
</p>

The scrambles and the state computation come from the
[Megaminx Image Editor](https://github.com/roudai/MegaminxImageEditor) website, and are tested against it:
with the same random numbers, the scrambles match the website character for character, and the states match
its simulation sticker for sticker.

- **Two styles**: WCA (7 lines) and Roudai (8 lines)
- **Your own random function**: pass a seeded random function to get the same scramble again
- **U face state**: 26 sticker colors in megaminx-image's [sticker order](https://github.com/roudai/megaminx-image#sticker-order)
- **One dependency**: [megaminx-image](https://www.npmjs.com/package/megaminx-image) (for color schemes and types)

## Install

```sh
npm install megaminx-scramble
```

Requires Node.js 22.12 or later, or any modern browser. The package is ES modules only.

## Quick start

```js
import { writeFileSync } from 'node:fs';
import { scramble, topState } from 'megaminx-scramble';
import { svg } from 'megaminx-image';

const text = scramble();                            // a WCA scramble
writeFileSync('top.svg', svg({ state: topState(text) })); // the U face after it
```

## Scrambles

```js
import { scramble } from 'megaminx-scramble';

scramble();                     // WCA style (the default)
scramble({ style: 'roudai' });  // Roudai style
```

A scramble is a string. Lines are joined with `\n`, and moves are separated by one space.

| Style | Lines | Each line | 1/5 turns (`R+` `R-` `D+` `D-`) |
|---|---|---|---|
| `'wca'` | 7 | `R` and `D` alternately, 10 moves (starting with `R`), then `U` or `U'` | none |
| `'roudai'` | 8 | `R` and `D` alternately, 8 moves (starting with `R`), then `U` or `U'` | the 3rd and 4th moves of each line |

In both styles, the last move of a line follows the `D` just before it: `U` after `D++` / `D+`, and `U'` after
`D--` / `D-` (as in WCA scrambles).

WCA style (this is the scramble of the first image above):

```text
R++ D++ R-- D-- R++ D++ R-- D-- R++ D++ U
R++ D-- R++ D++ R++ D++ R++ D-- R-- D++ U
R++ D++ R-- D-- R-- D-- R++ D++ R++ D++ U
R-- D-- R++ D-- R++ D++ R++ D-- R-- D++ U
R-- D-- R-- D++ R++ D-- R++ D-- R-- D++ U
R++ D++ R-- D-- R-- D-- R-- D++ R-- D-- U'
R-- D-- R-- D-- R++ D++ R++ D++ R-- D-- U'
```

Roudai style (the second image):

```text
R++ D++ R- D- R++ D++ R-- D-- U'
R++ D++ R+ D- R++ D++ R++ D++ U
R++ D-- R- D+ R++ D++ R-- D-- U'
R-- D-- R+ D+ R++ D++ R-- D-- U'
R++ D-- R+ D+ R++ D-- R-- D++ U
R-- D-- R- D+ R++ D-- R++ D-- U'
R-- D++ R+ D+ R-- D-- R-- D-- U'
R-- D++ R- D- R-- D-- R-- D-- U'
```

The Roudai style mixes in 1/5 turns, which mix the edge orientation much faster than 2/5 turns alone.
In the website's simulation, its 72 moves mix the edge orientation about as much as 110 WCA moves, and the
color connections about as much as 95 WCA moves (the WCA style itself has 77 moves). See
[the explanation on the website](https://megaminx.roudai.net/scramble) (in English and Japanese). In the
website's settings this style is called "New style", and in its code `'new'`.

### Notation

This is WCA (Pochmann) notation, which is different from the face-turn notation of megaminx-image.

| Move | Meaning |
|---|---|
| `R++` / `R--` | Turn everything except the L layer by 2/5 around the L axis (clockwise / counterclockwise, seen from the right) |
| `R+` / `R-` | The same by 1/5 |
| `D++` / `D--` | Turn everything except the U layer by 2/5 (clockwise / counterclockwise, seen from D) |
| `D+` / `D-` | The same by 1/5 |
| `U` / `U'` | Turn the U layer by 1/5 (clockwise / counterclockwise) |

### Random numbers

By default, scrambles use `crypto.getRandomValues`. You can pass your own `random` function, which returns a
number from 0 (inclusive) to 1 (exclusive). With the same sequence of numbers you always get the same
scramble, so a seeded random function lets you make a scramble again:

```js
// any seeded random function works; this is mulberry32
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

scramble({ random: seeded(2026) });  // the WCA scramble shown above, every time
```

`random` is called once for each `R` and `D` move, in order (70 times for WCA, 64 times for Roudai). A value
below 0.5 gives a clockwise move (`+`), and a value of 0.5 or above a counterclockwise move (`-`). It is not called for
the last `U` / `U'` of a line. This is the same as the website, so the same numbers give the same scramble
there too.

If `crypto.getRandomValues` is not available and you do not pass `random`, an error is thrown (it does not
fall back to `Math.random`).

## Reading a scramble

`scrambleStyle(text)` tells you which style a scramble is:

```js
import { scrambleStyle } from 'megaminx-scramble';

scrambleStyle(text);  // 'wca' or 'roudai'
```

Leading and trailing whitespace and blank lines, extra spaces or tabs between moves, and `\r\n` line endings
are ignored. If the text is neither style, a `SyntaxError` tells you which line is wrong:

```js
scrambleStyle('R++ D--');  // SyntaxError: Expected 7 lines (wca) or 8 lines (roudai), got 1
```

Whether the last `U` / `U'` of a line follows the `D` before it is not checked, so older records from the
website, where it was chosen separately, are still read.

## The U face after a scramble

`topState(moves)` applies the moves to a solved puzzle and returns the 26 sticker colors of the U face and the
top row of the side faces, in megaminx-image's
[sticker order](https://github.com/roudai/megaminx-image#sticker-order). Pass it to megaminx-image as `state`:

```js
import { scramble, topState } from 'megaminx-scramble';
import { stickerColors, svg } from 'megaminx-image';

const top = topState(scramble({ style: 'roudai' }));
svg({ state: top });            // the image
stickerColors({ state: top });  // the same 26 colors
```

- `moves` is any sequence of the moves in [Notation](#notation), separated by whitespace — a whole scramble,
  or just a few moves like `"R++ D- U"`. An empty string is the solved state.
- The U face is the face **in the U position** while you scramble, holding the puzzle as the notation says
  (the L layer stays still during `R`, and the U layer during `D`). `R` moves the U center too, so after a
  scramble the center of the U face is usually **not** the original U color. The state is returned as it is;
  the puzzle is not turned to bring the U center back.

### Color schemes

`scheme` maps faces to colors, in the same format as megaminx-image (see its
[colors](https://github.com/roudai/megaminx-image#colors)). After a scramble, a sticker of any face can be on
the U face, so the scheme must have **all 12 faces**. A scheme you pass **replaces** the default (it is not
merged with it). The default is megaminx-image's `DEFAULT_SCHEME`.

```js
import { DEFAULT_SCHEME } from 'megaminx-image';

topState(text, { scheme: { ...DEFAULT_SCHEME, U: 'w', D: 'y' } });
```

Colors are one-letter color codes or `#rrggbb` (upper or lower case). Hex colors are returned in lower case.

## Errors

Invalid input throws an error that says what is wrong. Nothing is silently ignored or replaced with a default.

| Case | Example |
|---|---|
| Options that are not an object | `TypeError: Options must be an object (got 5)` |
| Misspelled option | `TypeError: Unknown option: "styles"` |
| Unknown style | `TypeError: Unknown style: "new" (expected "wca" or "roudai")` |
| `random` that is not a function | `TypeError: "random" must be a function (got 0.5)` |
| `random()` that does not return a number | `TypeError: random() must return a number (got "a")` |
| `random()` out of range | `RangeError: random() must return a number in [0, 1) (got 1)` |
| No `crypto.getRandomValues` | `Error: crypto.getRandomValues is not available; pass a "random" function` |
| Scramble that is not a string | `TypeError: Scramble must be a string (got null)` |
| Empty scramble | `SyntaxError: Scramble is empty` |
| Wrong number of lines | `SyntaxError: Expected 7 lines (wca) or 8 lines (roudai), got 5` |
| A line that does not fit the style | `SyntaxError: Line 3 is not a valid wca line: "R++ D-- R+ …"` |
| The old 6-line Roudai style of the website | `SyntaxError: The old 6-line Roudai style is not supported` |
| Moves that are not a string | `TypeError: Moves must be a string (got 3)` |
| Unreadable move | `SyntaxError: Invalid move: "R2" (at position 4)` |
| Scheme that is not an object | `TypeError: "scheme" must be an object (got "u")` |
| Unknown face in a scheme | `TypeError: Unknown face: "FR"` |
| Unknown color in a scheme | `TypeError: Unknown color: "orange"` |
| A face with no color | `TypeError: No color set for face: DR` |

Line numbers count from 1 in the text you passed (blank lines included). Positions count characters from 0.

## TypeScript

Types are included:

```ts
import type { ScrambleOptions, ScrambleStyle, TopState, TopStateOptions } from 'megaminx-scramble';
```

## Versioning

This package follows semantic versioning. The following only change in a major version: the public API, the
scramble you get from a given sequence of random numbers, the order of the 26 stickers, and the default color
scheme (megaminx-image's `DEFAULT_SCHEME`).

## License

[MIT](LICENSE)
