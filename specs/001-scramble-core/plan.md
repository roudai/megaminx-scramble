# Implementation Plan: メガミンクスのスクランブルと、そのあとの上面の状態（megaminx-scramble v1）

**Branch**: `001-scramble-core` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-scramble-core/spec.md`

## Summary

メガミンクスのスクランブル（WCA 公式・Roudai 式）を作る・読む機能と、Pochmann 記法の手順を当てたあとの上面の
26 色を返す機能を、npm パッケージ `megaminx-scramble` として作る。スクランブルはサイトの `js/wca-scramble.js` を
TypeScript に書き写し、乱数の使い方まで同じにする。手を当てる計算は、サイトの `tools/scramble-sim.js` から
書き出した 132 枚の置換の表で行い、浮動小数点の幾何は実行時に使わない。132 枚から 26 枚への対応は megaminx-image の
並び順に合わせ、面の回転を並べた手順で megaminx-image と照らし合わせて確かめる（下調べで 1000 通りすべて一致した。
research.md の R3）。技術の選び方は megaminx-image にそろえる。

## Technical Context

**Language/Version**: TypeScript 5.x → ES2020 の ES モジュール。Node.js 22.12 以上（開発は 24）

**Primary Dependencies**: 実行時は `megaminx-image`（`^1.2.0`）だけ。開発：`typescript`・`vitest`・`@types/node`・
`@playwright/test`

**Storage**: N/A（置換の表と正解データはリポジトリのファイル）

**Testing**: Vitest（Node.js）、Playwright（Chromium・Firefox・WebKit で正解データの一部が同じになること）

**Target Platform**: Node.js 22.12 以上、ES2020 と `crypto.getRandomValues` が動くブラウザ

**Project Type**: library（npm パッケージ、入口 1 つ）

**Performance Goals**: 置かない（spec の Assumptions。1 つのスクランブルは最大 77 手 × 132 枚の置換）

**Constraints**: 実行時の依存は megaminx-image だけ、DOM・canvas に依存しない、サイトと同じスクランブル・同じ状態、
状態の計算に乱数・時刻を使わない

**Scale/Scope**: 公開の関数 3 つ（`scramble`・`scrambleStyle`・`topState`）と型 4 つ

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

設計のあと（Phase 1 のあと）にもう一度確かめた結果。

- [x] I. 既存のサイトと同じ結果：スクランブルは `wca-scramble.js` を書き写し、乱数の列とスクランブルの組を
  サイトのコードから書き出して確かめる。状態は `scramble-sim.js` から書き出した置換の表で計算し、手順と 132 枚の
  状態の組で確かめる（R1・R2・R4）。サイトとの違いは下の表
- [x] II. 同じ乱数なら同じ結果：`random` を渡せる。呼ぶ回数・順番・`< 0.5` はサイトと同じ。既定は
  `crypto.getRandomValues`（`Uint32` ÷ 2^32）で、無ければ `Error`。`topState` は乱数・時刻を使わない（R5）
- [x] III. 依存は megaminx-image だけ：`dependencies` は megaminx-image だけで、公開の入口（`DEFAULT_SCHEME`・
  `COLOR_CODES`・型）だけを使う。配色の表は持たない。DOM・canvas を使わず、描かない。型定義・ESM・Node 22.12 以上
  （R6・R9）
- [x] IV. 上面の状態はそのまま渡せる形：26 個の `Color` を Sticker order で返す。`scheme` は 12 面すべて、既定は
  `DEFAULT_SCHEME`。12 面の面の回転を並べた 1000 通りの手順で megaminx-image と照らし合わせる（R3）
- [x] V. テストを先に：タスクは各機能でテストを先に書く。期待値・決まった乱数・照らし合わせ・エラーのテストを持つ
- [x] VI. 小さく安定した公開の API：公開は `contracts/api.md` だけ。形式の名前は `'wca'`・`'roudai'`。132 枚の状態・
  面の回転・置換の表は公開しない。最初の版は 1.0.0（R10）
- [x] VII. 間違いはエラーにする：手順・スクランブルの文字列・形式の名前・乱数・配色・設定の名前と値の間違いは、
  標準のエラーの型で、どこが悪いかをメッセージに書く（R7・`contracts/api.md`）
- [x] VIII. 必要なものだけ作る：3 つの機能だけ。`encode` / `decode`・`new66`・`render` は作らない。内部の状態は
  132 枚の全体を持つので、あとで広げられる
- [x] IX. 文書：README（英語）に 2 つの形式と `'new'` との対応・乱数・上面の見方・megaminx-image との組み合わせ。
  例の画像はスクリプトで作り、作り直して変わらないことを CI で確かめる（R8）。開発の文書は日本語

### サイトとの違い（原則 I に照らして）

スクランブルの形・同じ乱数から出る文字列・状態は変えない。次は原則 I の「結果」に含めないもの。

| 違い | 理由 |
|---|---|
| 形式の名前 `'new'` を `'roudai'` にする | 原則 VI。古くなりにくい名前にする |
| 知らない形式の名前・関数でない `random` をエラーにする（サイトは `'wca'`・既定の乱数に切り替え） | 原則 VII |
| 0 以上 1 未満でない乱数の値をエラーにする（サイトは確かめない） | 原則 VII |
| `crypto` が無ければエラーにする（サイトは `Math.random`） | 原則 II |
| 読めない文字列をエラーにする（サイトの `styleOf` は `null`） | 原則 VII |
| `new66` を読むとエラーにする（サイトは `'new66'` を返す） | 原則 VIII（作らない形式） |
| 上面の 26 枚を返す（サイトに無い） | spec の Story 3 |

## Project Structure

### Documentation (this feature)

```text
specs/001-scramble-core/
├── plan.md              # この計画
├── research.md          # Phase 0：調べて決めたこと
├── data-model.md        # Phase 1：データの形
├── quickstart.md        # Phase 1：動くことを確かめる手順
├── contracts/
│   ├── api.md           # 公開の API・エラー
│   └── notation.md      # スクランブルの形・Pochmann 記法の読み方
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2（/speckit-tasks で作る）
```

### Source Code (repository root)

```text
src/
├── index.ts             # 入口（公開するものだけを export）
├── styles.ts            # 形式の定義（行の数・手の数・1/5 回転の位置。new66 は見分けるためだけ）
├── random.ts            # 既定の乱数・乱数の値の検証
├── scramble.ts          # scramble（スクランブルを作る）
├── parse.ts             # scrambleStyle（読む）・Pochmann 記法の手順を手の列にする
├── moves-table.ts       # 132 枚の置換の表・ステッカーの面・上面の 26 枚（生成。サイトから）
├── state.ts             # 手の列を当てた 132 枚の状態・上面の取り出し・topState
└── validate.ts          # 設定の名前と値・配色の検証と 16 進の正規化

scripts/
├── export-from-site.mjs     # サイトから置換の表・正解データを書き出す
└── build-readme-images.mjs  # README の画像の例を作る

test/
├── golden/              # scrambles.json・states.json・parse.json・face-moves.json（サイトから書き出し）
├── helpers/             # 正解データの読み込み・数を返す乱数など
├── scramble.test.ts     # 正解データとの一致・乱数の境目・呼ぶ回数・既定の乱数（SC-005：形式ごとに 1 万個、
│                        #   時計回り 49〜51%・重複なし）
├── random.test.ts
├── parse.test.ts        # 形式の判定・空白・エラー
├── state.test.ts        # 132 枚の状態の正解データとの一致・置換の性質
├── top-state.test.ts    # 26 枚・配色・エラー
├── cross-check.test.ts  # megaminx-image との照らし合わせ（SC-003：面の回転 1000 通り）
├── round-trip.test.ts   # SC-004：作ったスクランブル 1 万個を scrambleStyle → topState → megaminx-image の state に通す
├── options.test.ts      # 設定の名前と値
├── package.test.ts      # 依存・exports・公開する名前
├── readme-images.test.ts
└── browser/             # Playwright：ブラウザ 3 種で正解データの一部が同じ・既定の乱数が動く
                         #   （importmap で megaminx-image を node_modules から読む。research.md の R9）

.github/
├── workflows/ci.yml     # 変更を取り込む前の確認（原則の品質ゲート）
└── pull_request_template.md

docs/images/             # README の画像の例（生成）
README.md                # 英語
LICENSE                  # MIT
```

**Structure Decision**: 1 つのパッケージ（ライブラリ）で、入口は `.` の 1 つ。サイトから作るもの（置換の表・
正解データ）は `scripts/export-from-site.mjs` で生成し、生成した結果もリポジトリに入れる（サイトが無くても
テストできるように）。面の回転の置換は照らし合わせのテストにしか使わないので、`src/` ではなく
`test/golden/face-moves.json` に置く。

## Complexity Tracking

原則に反するところは無い。
