# megaminx-scramble

[English](README.md) | 日本語

**メガミンクスのスクランブル**（WCA 公式と Roudai 式）を作り、**スクランブルのあとの上面の状態**（U 面と、5 つの側面の
上段）を、[megaminx-image](https://github.com/roudai/megaminx-image) にそのまま渡して描ける形で返します。Node.js でも
ブラウザーでも同じように動きます。

<p>
  <img src="docs/images/wca.svg" width="160" alt="WCA 公式のスクランブルのあとの上面">
  <img src="docs/images/roudai.svg" width="160" alt="Roudai 式のスクランブルのあとの上面">
</p>

スクランブルと状態の計算は [Megaminx Image Editor](https://github.com/roudai/MegaminxImageEditor) のサイトから移した
もので、サイトと比べてテストしています。同じ乱数からはサイトと 1 文字も違わないスクランブルができ、状態はサイトの
シミュレーションとステッカー 1 枚まで一致します。

- **2 つの形式**：WCA 公式（7 行）と Roudai 式（8 行）
- **乱数の関数を渡せる**：seed 付きの乱数を渡せば、同じスクランブルを作り直せます
- **上面の状態**：megaminx-image の[ステッカーの番号](https://github.com/roudai/megaminx-image/blob/main/README.ja.md#ステッカーの番号)の順の 26 色
- **依存は 1 つ**：[megaminx-image](https://www.npmjs.com/package/megaminx-image)（配色と型のため）

## インストール

```sh
npm install megaminx-scramble
```

Node.js 22.12 以上か、最近のブラウザーで動きます。ES モジュールだけのパッケージです。

## 使い始め

```js
import { writeFileSync } from 'node:fs';
import { scramble, topState } from 'megaminx-scramble';
import { svg } from 'megaminx-image';

const text = scramble();                            // WCA 公式のスクランブル
writeFileSync('top.svg', svg({ state: topState(text) })); // そのあとの上面
```

## スクランブル

```js
import { scramble } from 'megaminx-scramble';

scramble();                     // WCA 公式（既定）
scramble({ style: 'roudai' });  // Roudai 式
```

スクランブルは文字列です。行は `\n` でつなぎ、手の間は空白 1 つです。

| 形式 | 行 | 1 行 | 1/5 回転の手（`R+` `R-` `D+` `D-`） |
|---|---|---|---|
| `'wca'` | 7 | `R` と `D` を交互に 10 手（`R` から）、最後に `U` か `U'` | なし |
| `'roudai'` | 8 | `R` と `D` を交互に 8 手（`R` から）、最後に `U` か `U'` | 各行の 3・4 手目 |

どちらの形式も、行の最後はすぐ前の `D` に合わせます。`D++` / `D+` のあとは `U`、`D--` / `D-` のあとは `U'` です
（WCA のスクランブルと同じ決まり）。

WCA 公式（上の 1 つ目の画像のスクランブル）：

```text
R++ D++ R-- D-- R++ D++ R-- D-- R++ D++ U
R++ D-- R++ D++ R++ D++ R++ D-- R-- D++ U
R++ D++ R-- D-- R-- D-- R++ D++ R++ D++ U
R-- D-- R++ D-- R++ D++ R++ D-- R-- D++ U
R-- D-- R-- D++ R++ D-- R++ D-- R-- D++ U
R++ D++ R-- D-- R-- D-- R-- D++ R-- D-- U'
R-- D-- R-- D-- R++ D++ R++ D++ R-- D-- U'
```

Roudai 式（2 つ目の画像）：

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

Roudai 式は 1/5 回転を混ぜるので、2/5 回転だけよりもエッジの向きがずっと早く混ざります。サイトのシミュレーションでは、
72 手で、エッジの向きは WCA 公式を約 110 手、色のつながりは約 95 手回したのと同じくらい崩れます（WCA 公式は 77 手）。
くわしくは[サイトの説明](https://megaminx.roudai.net/scramble)（日本語と英語）を見てください。サイトの設定では
「新方式」、サイトのコードでは `'new'` という名前です。

### 記法

WCA（Pochmann）の記法です。megaminx-image の面を回す記法とは別物です。

| 手 | 意味 |
|---|---|
| `R++` / `R--` | L 層を残して、それ以外を L の軸のまわりに 2/5 回転（右から見て時計回り / 反時計回り） |
| `R+` / `R-` | 同じ向きに 1/5 回転 |
| `D++` / `D--` | U 層を残して、それ以外を 2/5 回転（D から見て時計回り / 反時計回り） |
| `D+` / `D-` | 同じ向きに 1/5 回転 |
| `U` / `U'` | U 層を 1/5 回転（時計回り / 反時計回り） |

### 乱数

既定では `crypto.getRandomValues` を使います。自分の `random` の関数（0 以上 1 未満の数を返す）も渡せます。同じ数の列
からはいつも同じスクランブルができるので、seed 付きの乱数を渡せば同じスクランブルを作り直せます。

```js
// seed 付きの乱数ならどれでもよい。これは mulberry32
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

scramble({ random: seeded(2026) });  // いつでも上の WCA 公式のスクランブル
```

`random` は `R` と `D` の手ごとに順に 1 回ずつ呼びます（WCA 公式は 70 回、Roudai 式は 64 回）。0.5 未満なら時計回り
（`+`）、0.5 以上なら反時計回り（`-`）です。行の最後の `U` / `U'` では呼びません。サイトと同じなので、同じ数を
渡せばサイトでも同じスクランブルになります。

`crypto.getRandomValues` が無い環境で `random` を渡さないと、エラーになります（`Math.random` には切り替えません）。

## スクランブルを読む

`scrambleStyle(text)` で、スクランブルがどちらの形式かが分かります。

```js
import { scrambleStyle } from 'megaminx-scramble';

scrambleStyle(text);  // 'wca' か 'roudai'
```

前後の空白と空行、手の間の余分な空白やタブ、`\r\n` の改行は無視します。どちらの形式にも合わなければ、どの行が悪いかを
`SyntaxError` で知らせます。

```js
scrambleStyle('R++ D--');  // SyntaxError: Expected 7 lines (wca) or 8 lines (roudai), got 1
```

行の最後の `U` / `U'` がすぐ前の `D` と合っているかは確かめません。そのため、向きを別に選んでいたサイトの古い記録も読めます。

## スクランブルのあとの上面

`topState(moves)` は、揃った状態に手順を当て、U 面と側面の上段の 26 枚の色を、megaminx-image の
[ステッカーの番号](https://github.com/roudai/megaminx-image/blob/main/README.ja.md#ステッカーの番号)の並び順で返します。
megaminx-image の `state` に渡してください。

```js
import { scramble, topState } from 'megaminx-scramble';
import { stickerColors, svg } from 'megaminx-image';

const top = topState(scramble({ style: 'roudai' }));
svg({ state: top });            // 画像
stickerColors({ state: top });  // 同じ 26 色
```

- `moves` は[記法](#記法)の手を空白で区切って並べたものです。スクランブル全体でも、`"R++ D- U"` のような短い手順でも
  かまいません。空の文字列は揃った状態です。
- 上面とは、記法のとおりに持って（`R` のあいだは L 層、`D` のあいだは U 層が動かない）スクランブルしたときに
  **U の位置にある面**です。`R` は U のセンターも動かすので、スクランブルのあとの上面のセンターは、たいてい元の U の色
  **ではありません**。状態はそのまま返し、U のセンターを戻すように持ち替えたりはしません。

### 配色

`scheme` は面から色への対応で、megaminx-image と同じ形です（megaminx-image の
[色](https://github.com/roudai/megaminx-image/blob/main/README.ja.md#色)を見てください）。スクランブルのあとは、どの面の
ステッカーも上面に来うるので、配色には **12 面すべて**が要ります。渡した配色は既定の配色と**置き換わります**（混ぜません）。
既定は megaminx-image の `DEFAULT_SCHEME` です。

```js
import { DEFAULT_SCHEME } from 'megaminx-image';

topState(text, { scheme: { ...DEFAULT_SCHEME, U: 'w', D: 'y' } });
```

色は 1 文字の色コードか `#rrggbb`（大文字・小文字とも）です。16 進の色は小文字にそろえて返します。

## エラー

間違った入力は、どこが悪いかが分かるエラーになります。黙って無視したり、既定の値に置き換えたりはしません。

| 場面 | 例 |
|---|---|
| オプションがオブジェクトでない | `TypeError: Options must be an object (got 5)` |
| オプションの名前の打ち間違い | `TypeError: Unknown option: "styles"` |
| 知らない形式 | `TypeError: Unknown style: "new" (expected "wca" or "roudai")` |
| `random` が関数でない | `TypeError: "random" must be a function (got 0.5)` |
| `random()` が数を返さない | `TypeError: random() must return a number (got "a")` |
| `random()` が範囲外 | `RangeError: random() must return a number in [0, 1) (got 1)` |
| `crypto.getRandomValues` が無い | `Error: crypto.getRandomValues is not available; pass a "random" function` |
| スクランブルが文字列でない | `TypeError: Scramble must be a string (got null)` |
| 空のスクランブル | `SyntaxError: Scramble is empty` |
| 行の数が合わない | `SyntaxError: Expected 7 lines (wca) or 8 lines (roudai), got 5` |
| 行が形式に合わない | `SyntaxError: Line 3 is not a valid wca line: "R++ D-- R+ …"` |
| サイトの以前の 6 行の Roudai 式 | `SyntaxError: The old 6-line Roudai style is not supported` |
| 手順が文字列でない | `TypeError: Moves must be a string (got 3)` |
| 読めない手 | `SyntaxError: Invalid move: "R2" (at position 4)` |
| 配色がオブジェクトでない | `TypeError: "scheme" must be an object (got "u")` |
| 配色に知らない面 | `TypeError: Unknown face: "FR"` |
| 配色に知らない色 | `TypeError: Unknown color: "orange"` |
| 色の無い面 | `TypeError: No color set for face: DR` |

行の番号は、渡した文字列の先頭の行を 1 とした番号です（空行も数えます）。位置は、先頭の文字を 0 とした文字の位置です。

## TypeScript

型定義が入っています。

```ts
import type { ScrambleOptions, ScrambleStyle, TopState, TopStateOptions } from 'megaminx-scramble';
```

## バージョン

セマンティック バージョニングに従います。公開の API、決まった乱数の列からできるスクランブル、26 枚の並び順、既定の配色
（megaminx-image の `DEFAULT_SCHEME`）は、メジャーバージョンを上げるときだけ変えます。

## ライセンス

[MIT](LICENSE)
