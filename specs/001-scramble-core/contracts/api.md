# Contract: 公開の API（megaminx-scramble 1.0.0）

ここに書いたものだけを公開する。名前・引数・戻り値・同じ乱数の列から出るスクランブル・上面の並び順を変えるのは
メジャー版を上げるときだけ（原則 VI）。型は TypeScript で示す。スクランブルの形と記法は `notation.md`、データの中身は
`../data-model.md`。

## 型

```ts
import type { Color, Scheme } from 'megaminx-image';

type ScrambleStyle = 'wca' | 'roudai';

interface ScrambleOptions {
  style?: ScrambleStyle;        // 既定 'wca'
  random?: () => number;        // 0 以上 1 未満を返す関数。既定は crypto.getRandomValues
}

interface TopStateOptions {
  scheme?: Scheme;              // 12 面すべての色。既定は megaminx-image の DEFAULT_SCHEME（足し合わせず置き換える）
}

type TopState = Color[];        // 26 個。megaminx-image の Sticker order
```

- 値が `undefined` の設定は、指定しないのと同じ。
- 知らない設定の名前は `TypeError: Unknown option: "…"`（megaminx-image と同じ文）。

## `megaminx-scramble`

```ts
function scramble(options?: ScrambleOptions): string;
function scrambleStyle(text: string): ScrambleStyle;
function topState(moves: string, options?: TopStateOptions): TopState;

export type { ScrambleStyle, ScrambleOptions, TopStateOptions, TopState };
```

### `scramble`

- `notation.md` の形のスクランブルを返す。行は `\n` でつなぎ、前後に空白・改行を付けない。
- `random` は、行の順に、各行の `R`・`D` の手の順に 1 回ずつ呼ぶ（WCA 公式は 70 回、Roudai 式は 64 回）。値が 0.5 未満
  なら時計回り（`+`）、そうでなければ反時計回り（`-`）。行の最後の `U` / `U'` のためには呼ばない。

### `scrambleStyle`

- スクランブルの文字列を読み、形式を返す。空白の扱いと厳しさは `notation.md` の「読むとき（`scrambleStyle`）」。

### `topState`

- Pochmann 記法の手順（`notation.md`）を揃った状態に当てた、上面の 26 色を返す。スクランブルの文字列をそのまま
  渡せる。空の手順は揃った状態。
- 返した配列は megaminx-image の `svg({ state })`・`stickerColors({ state })` にそのまま渡せる。
- 16 進の色は小文字にそろえて返す。
- 上面のセンター（0 番）は、元の U の色とは限らない（`R` は U のセンターも動かす）。持ち替えて直さない。

### 例

```js
import { scramble, scrambleStyle, topState } from 'megaminx-scramble';
import { svg } from 'megaminx-image';

const text = scramble({ style: 'roudai' });
scrambleStyle(text);                     // 'roudai'
const image = svg({ state: topState(text) });
```

## エラー

メッセージは英語。どの入力のどこが悪いかを書く。

| 場面 | 例 |
|---|---|
| 設定がオブジェクトでない | `TypeError: Options must be an object (got 5)` |
| 知らない設定の名前 | `TypeError: Unknown option: "styles"` |
| 知らない形式の名前 | `TypeError: Unknown style: "new" (expected "wca" or "roudai")` |
| `random` が関数でない | `TypeError: "random" must be a function (got 0.5)` |
| 乱数の値が数でない | `TypeError: random() must return a number (got "a")` |
| 乱数の値が 0 以上 1 未満でない | `RangeError: random() must return a number in [0, 1) (got 1)` |
| `crypto.getRandomValues` が無い | `Error: crypto.getRandomValues is not available; pass a "random" function` |
| 読む文字列が文字列でない | `TypeError: Scramble must be a string (got null)` |
| 空の文字列・空白だけ | `SyntaxError: Scramble is empty` |
| 行の数が合わない | `SyntaxError: Expected 7 lines (wca) or 8 lines (roudai), got 5` |
| 行が形式に合わない | `SyntaxError: Line 3 is not a valid wca line: "R++ D-- R+ D++ …"` |
| `new66` | `SyntaxError: The old 6-line Roudai style is not supported` |
| 手順が文字列でない | `TypeError: Moves must be a string (got 3)` |
| 読めない手 | `SyntaxError: Invalid move: "R2" (at position 4)` |
| 配色がオブジェクトでない | `TypeError: "scheme" must be an object (got "u")` |
| 配色に知らない面 | `TypeError: Unknown face: "FR"` |
| 配色に知らない色 | `TypeError: Unknown color: "orange"` |
| 配色に色の無い面 | `TypeError: No color set for face: DR` |

- 行の番号は、渡した文字列の 1 から数えた行の番号（前の空行も数える）。
- 手の位置は、渡した文字列の 0 から数えた文字の位置（megaminx-image と同じ）。
- 文の細かい言い回しは実装で変えてよいが、型と、含める情報（名前・値・行の番号・位置）は変えない。
