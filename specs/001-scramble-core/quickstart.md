# Quickstart: 動くことを確かめる手順

## 前提

- Node.js 22.12 以上
- 正解データを書き出し直すときだけ、隣にサイトのリポジトリ `../MegaminxImageEditor`

## 準備と確認

```sh
npm ci
npm run build        # dist/ に JS と .d.ts
npm run typecheck
npm test             # 正解データ・決まった乱数・照らし合わせ・エラーのテスト
npm run test:browser # ブラウザ 3 種（初回は npx playwright install）
```

## 正解データを書き出し直す（サイトが変わったとき）

```sh
SITE_REPO=../MegaminxImageEditor npm run export:site
git diff test/golden src/moves-table.ts   # 変わったら、原則 I に照らして理由を確かめる
```

## 動かして確かめる

```sh
node --input-type=module -e "
import { scramble, scrambleStyle, topState } from './dist/index.js';
import { svg } from 'megaminx-image';
const zeros = () => 0;
const s = scramble({ style: 'roudai', random: zeros });
console.log(s);                 // 8 行、すべて時計回りで各行の最後は U
console.log(scrambleStyle(s));  // roudai
const top = topState(s);
console.log(top.length);        // 26
console.log(svg({ state: top }).startsWith('<svg'));  // true
"
```

期待すること：

- `scramble()` を引数なしで何度か呼ぶと、毎回ちがう 7 行のスクランブルになる（spec の Story 1）。
- 形の崩れた文字列を `scrambleStyle` に渡すと、行の番号つきの `SyntaxError` になる（Story 2）。
- `topState('R++')` の 0 番は、既定の配色の U の色（`'u'`）ではない（Story 3）。
- `topState('R2')` は `SyntaxError: Invalid move: "R2" (at position 0)` になる（`contracts/api.md`）。

## README の画像

```sh
npm run build:readme-images
git diff --exit-code docs/images   # 作り直しても変わらない（原則 IX）
```
