---

description: "megaminx-scramble v1（スクランブルを作る・読む・上面の状態）のタスク"
---

# Tasks: メガミンクスのスクランブルと、そのあとの上面の状態（megaminx-scramble v1）

**Input**: `specs/001-scramble-core/` の plan.md・spec.md・research.md・data-model.md・contracts/・quickstart.md

**Tests**: 原則 V（テストを先に）により必須。各フェーズのテストを先に書き、`npx vitest run <ファイル>` で
**失敗することを確かめてから**実装する。サイトの正解データ（原則 I）・決まった乱数（原則 II）・megaminx-image との
照らし合わせ（原則 IV）・エラー（原則 VII）のテストを必ず持つ。

**サイト**: サイトのリポジトリ。既定 `../MegaminxImageEditor`（環境変数 `SITE_REPO` で変える）。
写し元は `js/wca-scramble.js`（スクランブル）と `tools/scramble-sim.js`（手を当てる）。

**テストの import**: 公開の関数のテストは `../src/index.js` から import する（公開の入口を通して確かめる）。
内部の関数のテストは、そのファイル（`../src/state.js` など）から import する。

## 内部の関数（テストが直接呼ぶもの。公開しない）

| ファイル | 関数・値 | 中身 |
|---|---|---|
| `src/styles.ts` | `STYLES: Readonly<Record<'wca' \| 'roudai' \| 'new66', { lines: number; moves: number; quarter: readonly number[] }>>` | data-model.md の「形式」 |
| `src/random.ts` | `defaultRandom(): number` | `crypto.getRandomValues` の値 ÷ 2^32。無ければ `Error` |
| `src/random.ts` | `checkRandomValue(value: unknown): number` | 0 以上 1 未満の数ならそのまま返す。違えば `TypeError` / `RangeError` |
| `src/validate.ts` | `checkOptions(options: unknown, allowed: readonly string[]): Record<string, unknown>` | `undefined` は `{}`。オブジェクトでない・知らない名前はエラー。値が `undefined` の項目は除いて返す |
| `src/validate.ts` | `normalizeScheme(scheme: unknown): Readonly<Record<Face, Color>>` | research.md の R6 |
| `src/parse.ts` | `parseMoves(text: string): Move[]` | `Move = { axis: 'R' \| 'D' \| 'U'; turns: 1 \| 2 \| 3 \| 4 }`（data-model.md の「手」） |
| `src/state.ts` | `solved(): number[]` | `[0, 1, …, 131]` |
| `src/state.ts` | `applyPerm(state: readonly number[], perm: readonly number[], turns: number): number[]` | `perm`（`perm[元] = 先`）を `turns` 回当てる |
| `src/state.ts` | `applyMoves(state: readonly number[], moves: readonly Move[]): number[]` | `PERM` で手の列を当てる |
| `src/state.ts` | `topColors(state: readonly number[], scheme: Readonly<Record<Face, Color>>): Color[]` | `TOP`・`FACE_OF` で 26 色を取り出す |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 並べて進められる（別のファイルで、終わっていないタスクに依存しない）
- **[Story]**: 対応するユーザー ストーリー（US1〜US3。spec.md）

---

## Phase 1: Setup（土台）

**Purpose**: パッケージとテストの道具を用意する（research.md の R9）

- [X] T001 `package.json` を作る：`name: "megaminx-scramble"`・`version: "1.0.0"`・`description`（英語）・`keywords`・
  `license: "MIT"`・`author: "roudai"`・`repository`（`git+https://github.com/roudai/megaminx-scramble.git`）・
  `type: "module"`・`engines.node: ">=22.12"`・`sideEffects: false`・`files: ["dist", "LICENSE", "README.md"]`・
  `exports` に `"."`（`types: ./dist/index.d.ts`・`default: ./dist/index.js`）と `"./package.json"` だけ。
  `dependencies` は `megaminx-image: "^1.2.0"` だけ。`devDependencies`：`typescript`・`vitest`・`@types/node`・
  `@playwright/test`（版は `../megaminx-image/package.json` にそろえる）。
  `scripts`：`build`（`tsc -p tsconfig.build.json`）・`typecheck`（`tsc -p tsconfig.json`）・`test`（`vitest run`）・
  `test:browser`（`npm run build && playwright test -c test/browser --pass-with-no-tests`）・
  `export:site`（`node scripts/export-from-site.mjs`）・
  `build:readme-images`（`npm run build && node scripts/build-readme-images.mjs`）・
  `prepublishOnly`（`npm run build && npm run typecheck && npm test`）。`npm install` を実行する
- [X] T002 [P] `LICENSE`（MIT、著作者 roudai、2026）と `.gitignore`（`node_modules/`・`dist/`・`test-results/`・
  `playwright-report/`）を作る
- [X] T003 [P] `tsconfig.json` と `tsconfig.build.json` を `../megaminx-image/tsconfig*.json` と同じ形で作る
  （`strict`・`target: ES2020`・`module`/`moduleResolution: NodeNext`・`verbatimModuleSyntax`。`tsconfig.json` は
  `src`・`test`・`vitest.config.ts` を含む。build は `src` だけ、`outDir: dist`・`declaration: true`）
- [X] T004 [P] テストの道具を作る：`vitest.config.ts`（`test/**/*.test.ts`、環境は node、`passWithNoTests: true`）と、
  `test/browser/` の `playwright.config.ts`・`serve.mjs`・`blank.html`（`../megaminx-image/test/browser/` の同じ名前の
  ファイルを元にする。ポートは megaminx-image の 4178 と重ならないよう **4179**、`testMatch: '*.spec.ts'`、
  Chromium・Firefox・WebKit の 3 つ。`blank.html` の題は `megaminx-scramble browser test`）。テスト（`*.spec.ts`）は
  T030 で作る
- [X] T005 [P] `.github/workflows/ci.yml` を作る（原則の「開発の流れと品質ゲート」）。プルリクエストと main への push で、
  Node.js 22.x と 24.x の両方で：`npm ci` → `npm run build` → `npm run typecheck` → `npm test`
  → 実行時の依存が megaminx-image だけかの確認（`node -e "const d=Object.keys(require('./package.json').dependencies||{});process.exit(d.length===1&&d[0]==='megaminx-image'?0:1)"`）
  → `npx playwright install --with-deps` → `npm run test:browser`
  → README の画像（`scripts/build-readme-images.mjs` があるときだけ `npm run build:readme-images && git diff --exit-code docs/images`）。
  あわせて `.github/pull_request_template.md` に原則の確認欄を作る（「公開の API・同じ乱数から出るスクランブル・上面の
  並び順を変えたか → 変えたならメジャー版を上げたか」「サイトと違う結果にしたか → 原則の変更として記録したか」）

---

## Phase 2: Foundational（すべてのストーリーの前提）

**Purpose**: サイトから置換の表と正解データを書き出す。形式の定義と設定の検証の共通部分。ここが終わるまでストーリーに進まない

- [X] T006 `scripts/export-from-site.mjs` を作る（research.md の R2・R3・R4、data-model.md）。`SITE_REPO`（既定
  `../MegaminxImageEditor`）から `createRequire` で `js/wca-scramble.js` と `tools/scramble-sim.js` を読み込み、
  `git -C <SITE> rev-parse HEAD` で commit を得る（`../megaminx-image/scripts/export-from-site.mjs` と同じやり方）。
  次を書き出す（どれも「生成。手で直さない」とファイルの先頭か `site` に書く）：
  - `src/moves-table.ts`：`PERM: { R, D, U }`（1/5 回転。`apply(identity(), m, 1)` の結果 `a` を `perm[a[j]] = j` で
    逆にしたもの）・`FACE_OF`（`ST[i].face`）・`TOP`（research.md R3 の決まりで `ST` の `face` と `key` から求めた 26 個）・
    `SITE_COMMIT`。`readonly` の配列として書く。`Face` の型は `megaminx-image` から `import type` する
  - `test/golden/face-moves.json`：12 面の 1/5 回転（サイトの手の名前 `'f' + 面`）の置換（同じく逆にしたもの）
  - `test/golden/scrambles.json`：形式ごとに 100 組以上の `{ style: 'wca' | 'roudai', random: number[], scramble }`。
    乱数の列はスクリプトの中の決まった種の擬似乱数（例：mulberry32）で作り、サイトの `megaminx(() => 列の次, 'wca' | 'new')`
    に渡す。サイトが呼んだ回数ちょうどの数だけ保存する。形式ごとに境目の列（全部 0、全部 0.5、全部 0.4999999、全部 0.99、
    0 と 0.99 を交互）も入れる
  - `test/golden/states.json`：100 組以上の `{ moves, state: number[132] }`。手順は、両方の形式のスクランブル（上の
    `scrambles.json` から一部）、`U` を含まない手順、ランダムな Pochmann の手の並び（10 種類すべてを含む）、`D+ U`・
    `D+ U'`・`R++`・空の手順。状態はサイトの `apply()` で 1 手ずつ当てて作る
  - `test/golden/parse.json`：`{ text, style }` の配列。`style` はサイトの `styleOf(text)` の答え（`'wca'`・`'new'`・
    `'new66'`・`null`）のまま。両方の形式の正しい文字列、前後の空白と空行・行末の空白・手の間の複数の空白・タブ・
    全角の空白・CRLF・途中の空行・空文字列・空白だけ・行の数の違い・手の数の違い・1/5 回転の位置の違い・行の最後の
    `U` が無い・`U` / `U'` が前の `D` と合わない・`new66` の形・小文字・`R+++` を含む

  書き出したあと、スクリプトの中で「`PERM` と `face-moves.json` の表で当てた結果が、全部の手（1〜4 回）でサイトの
  `apply` と同じ」こと、`TOP` が 26 個で重ならないことを確かめ、違えば書き出さずに止まる。
  実行して生成したファイルもリポジトリに入れる
- [X] T007 [P] `test/helpers/golden.ts`（正解データの読み込みと型）と `test/helpers/random.ts`（配列の数を順に返し、
  呼ばれた回数を数える乱数の関数。使い切ったら投げる）を作る
- [X] T008 [P] `test/styles.test.ts` を書く：`STYLES` の `wca` は 7 行・10 手・1/5 回転なし、`roudai` は 8 行・8 手・
  2 と 3、`new66` は 6 行・10 手・0・1・4・5。サイトの `wca-scramble.js` の `STYLES` と同じ値（data-model.md）。
  **失敗することを確かめる**
- [X] T009 [P] `test/options.test.ts` を書く（`checkOptions`）：`undefined` は `{}`、オブジェクトでない（数・文字列・
  `null`・配列）は `TypeError: Options must be an object (got …)`、知らない名前は `TypeError: Unknown option: "…"`、
  値が `undefined` の項目は指定しないのと同じ（contracts/api.md）。**失敗することを確かめる**
- [X] T010 `src/styles.ts` に `STYLES` を作り、T008 を通す
- [X] T011 `src/validate.ts` に `checkOptions` を作り、T009 を通す

**Checkpoint**: `npm run export:site` で表と正解データができ、`npx vitest run test/styles.test.ts test/options.test.ts` が通る

---

## Phase 3: User Story 1 - WCA 公式・Roudai 式のスクランブルを作る (Priority: P1) 🎯 MVP

**Goal**: `scramble({ style, random })` で、サイトと 1 文字も違わないスクランブルを返す（FR-001〜006）

**Independent Test**: `test/golden/scrambles.json` のすべての組で、同じ乱数の列から同じ文字列になる

### Tests for User Story 1 (REQUIRED - write first, confirm they fail) ⚠️

- [X] T012 [P] [US1] `test/random.test.ts` を書く：`defaultRandom` が 0 以上 1 未満を返す、`vi.stubGlobal('crypto', undefined)`
  で消すと `Error: crypto.getRandomValues is not available; pass a "random" function`（テストのあとで
  `vi.unstubAllGlobals()` で戻す）、`checkRandomValue`（`0`・`0.4999`・`0.999` は通る、`1`・`-0.1`・`NaN`・`Infinity` は
  `RangeError`、`'a'`・`undefined` は `TypeError`）
- [X] T013 [P] [US1] `test/scramble.test.ts` を書く（`scramble` は `../src/index.js` から）：
  - 正解データ：`scrambles.json` のすべての組で `scramble({ style, random: 列 })` が一致し、列をちょうど使い切る
    （SC-001。呼ぶ回数が wca 70・roudai 64）
  - 形：既定は `'wca'`（7 行）、`'roudai'` は 8 行で各行の 3・4 手目だけが 1/5 回転、各行の最後が前の `D` の向きに合う、
    行は `\n` でつなぎ前後に空白が無い
  - 境目：常に 0 → wca はすべて `R++`・`D++` と `U`、roudai は 3・4 手目が `R+`・`D+` でほかは `++`、各行の最後は `U`。
    常に 0.5 と 0.99 → 同じ形で向きがすべて反時計回り（`--`・`-`）、各行の最後は `U'`
  - エラー：知らない形式（`'new'`・`'WCA'`）・関数でない `random`・乱数が範囲外・知らない設定の名前・設定が
    オブジェクトでない（contracts/api.md の表の文と型）。`random: undefined`・`style: undefined` はエラーにならない
  - 既定の乱数（SC-005）：形式ごとに 10000 個作り、すべての `R`・`D` の手を合わせた時計回りの割合が 49〜51%、重複なし

  **T012・T013 が失敗することを確かめる**

### Implementation for User Story 1

- [X] T014 [US1] `src/random.ts` に `defaultRandom`（`crypto` が無ければ呼んだときに `Error`）と `checkRandomValue` を作り、
  T012 を通す
- [X] T015 [US1] `src/scramble.ts` に `scramble(options?)` を作り（`wca-scramble.js` の `megaminx()`・`lineText()` を
  書き写す。research.md の R1・R5。設定は `checkOptions(options, ['style', 'random'])`）、`src/index.ts` で `scramble` と
  型 `ScrambleStyle`・`ScrambleOptions` を export する（contracts/api.md）。T013 を通す

**Checkpoint**: `npx vitest run test/scramble.test.ts test/random.test.ts` が通る。ここまでで出せる（MVP）

---

## Phase 4: User Story 2 - スクランブルの文字列を読み、形式を知る (Priority: P2)

**Goal**: `scrambleStyle(text)` で形式を返し、合わなければ行の番号つきのエラーにする（FR-007〜010）

**Independent Test**: `test/golden/parse.json` のすべての文字列で、サイトの答えと同じ形式か、決まったエラーになる

### Tests for User Story 2 (REQUIRED - write first, confirm they fail) ⚠️

- [X] T016 [P] [US2] `test/parse.test.ts` を書く（`scrambleStyle` は `../src/index.js` から）：
  - 正解データ：`parse.json` のすべてで、サイトの `'wca'` → `'wca'`、`'new'` → `'roudai'`、`'new66'` →
    `SyntaxError: The old 6-line Roudai style is not supported`、`null` → `SyntaxError`
  - 文：空・空白だけ → `Scramble is empty`、行の数（5 行）→ `Expected 7 lines (wca) or 8 lines (roudai), got 5`、
    7 行で 3 行目が崩れている → `Line 3 is not a valid wca line: "…"`、先頭に空行が 2 つあると行の番号も 2 つずれる
    （元の文字列の行の番号）、WCA 公式の途中に空行が 1 つ → `Line 1 is not a valid roudai line`（contracts/notation.md）
  - 文字列でない値（`null`・数・配列）→ `TypeError: Scramble must be a string`

  **失敗することを確かめる**

### Implementation for User Story 2

- [X] T017 [US2] `src/parse.ts` に `scrambleStyle(text)` を作り（contracts/notation.md の「読むとき」の手順。形式ごとの
  行の正規表現は `STYLES` から作る。サイトの `lineRe` と同じ形）、`src/index.ts` で export する。T016 を通す

**Checkpoint**: `npx vitest run test/parse.test.ts` が通る

---

## Phase 5: User Story 3 - スクランブルのあとの上面の状態を、megaminx-image に渡せる形で受け取る (Priority: P3)

**Goal**: `topState(moves, { scheme })` で、上面の 26 色を megaminx-image の並び順で返す（FR-011〜015）

**Independent Test**: `test/golden/states.json` のすべてで状態と上面がサイトと一致し、面の回転 1000 通りで
megaminx-image の `stickerColors({ alg })` と 26 色が一致する

### Tests for User Story 3 (REQUIRED - write first, confirm they fail) ⚠️

- [X] T018 [P] [US3] `test/state.test.ts` を書く（`parseMoves`・`solved`・`applyPerm`・`applyMoves`）：
  - 正解データ：`states.json` のすべてで `applyMoves(solved(), parseMoves(moves))` が `state` と一致
  - 置換の性質：`PERM` の `R`・`D`・`U` はどれも 0〜131 の並べ替えで、`applyPerm` で 5 回当てると元に戻る。`R` は L 層を、
    `D` は U 層を動かさない（`FACE_OF` と `TOP` は使わず、`states.json` の `R++`・`D+ U` などで確かめてもよい）
  - `parseMoves`：10 種類の手の `turns`（data-model.md の表）、空・空白だけは `[]`、改行・タブ・全角の空白で区切れる、
    読めない手（`R2`・`U2`・`U1`・`R+++`・`r++`・`F`・`R＋＋`・`U’`・`R++D--`）は
    `SyntaxError: Invalid move: "…" (at position N)`（N は元の文字列の 0 から数えた位置。前に空白があるときも確かめる）
- [X] T019 [P] [US3] `test/top-state.test.ts` を書く（`topState` は `../src/index.js` から）：
  - 正解データ（SC-002）：`states.json` のすべてで `topState(moves)` が、`state` から
    `DEFAULT_SCHEME[FACE_OF[state[TOP[j]]]]` で作った 26 色と一致
  - 空の手順は、megaminx-image の `stickerColors()`（何も指定しない）と同じ 26 色
  - `R` と `D` だけの手順では、`TOP` の位置のうち `PERM.R` と `PERM.D` の両方で動かない位置（`PERM.R[p] === p &&
    PERM.D[p] === p`。ちょうど 8 個あることも確かめる）の色が、揃った状態の色のまま
  - `R++` のあとの 0 番は `'u'` ではない
  - 配色：12 面すべての配色でその色、`#FF00AA` → `#ff00aa`、既定と混ぜない（11 面だけ →
    `TypeError: No color set for face: …`）、知らない面 → `Unknown face`、知らない色 → `Unknown color`、配色がオブジェクト
    でない → `TypeError: "scheme" must be an object`、`{ scheme: undefined }` は既定の配色
  - 手順が文字列でない → `TypeError: Moves must be a string`、設定がオブジェクトでない（`topState('', 5)`）→
    `Options must be an object`、知らない設定の名前 → `Unknown option`
- [X] T020 [P] [US3] `test/cross-check.test.ts` を書く（原則 IV・SC-003。`solved`・`applyPerm`・`topColors`）：決まった種の
  擬似乱数で、12 面の面の回転を 1〜25 手並べた手順を 1000 通り作り、`face-moves.json` の置換を `applyPerm` で当てて
  `topColors(…, DEFAULT_SCHEME)` で取り出した 26 色と、同じ手順を megaminx-image の記法にした
  `stickerColors({ alg })` が一致する。記法は 1 回 `X`・2 回 `X2`・3 回 `X2'`・4 回 `X'`（megaminx-image の README の
  Notation）。12 面すべてが使われていることも確かめる

  **T018〜T020 が失敗することを確かめる**（`src/state.ts` が無いので import で失敗する）

### Implementation for User Story 3

- [X] T021 [US3] `src/parse.ts` に `parseMoves` を足す（contracts/notation.md の「上面の状態の手順」。位置は元の文字列の位置）
- [X] T022 [US3] `src/state.ts` に `solved`・`applyPerm`・`applyMoves`（`PERM` の 2〜4 回は読み込んだときに作っておく）・
  `topColors` を作る。T018・T020 を通す
- [X] T023 [US3] `src/validate.ts` に `normalizeScheme` を足す（research.md の R6。12 面は `Object.keys(DEFAULT_SCHEME)`、
  色は `COLOR_CODES` のキーか `/^#[0-9a-fA-F]{6}$/`、16 進は小文字に）
- [X] T024 [US3] `src/state.ts` に `topState(moves, options?)` を作り（設定は `checkOptions(options, ['scheme'])`、既定は
  `DEFAULT_SCHEME`）、`src/index.ts` で `topState` と型 `TopStateOptions`・`TopState` を export する。T019 を通す

**Checkpoint**: `npx vitest run test/state.test.ts test/top-state.test.ts test/cross-check.test.ts` が通る

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: ストーリーをまたぐ確かめ・ブラウザ・文書

- [ ] T025 [P] `test/round-trip.test.ts` を書いて通す（SC-004。US1〜US3 がすべて要る）：決まった種の擬似乱数で両方の形式の
  スクランブルを合わせて 10000 個作り、どれも `scrambleStyle` で作った形式と判定され、`topState` がエラーにならず、
  その結果を megaminx-image の `svg({ state })` に渡してもエラーにならない
- [ ] T026 [P] `test/package.test.ts` を書いて通す：`dependencies` が megaminx-image だけ、`exports` が `"."` と
  `"./package.json"` だけ、`src/index.ts` から export される値が `scramble`・`scrambleStyle`・`topState` の 3 つだけ
  （原則 III・VI、FR-016）
- [ ] T027 `scripts/readme-images.mjs` を作る（`../megaminx-image/scripts/readme-images.mjs` と同じ形。research.md の R8）：
  `readmeImages({ scramble, topState, svg })` が `{ 'wca.svg': …, 'roudai.svg': … }` を返す。決まった乱数の列
  （スクリプトの中の数の配列）で両方の形式のスクランブルを作り、`topState` を megaminx-image の `svg({ state })` に渡す
- [ ] T028 `test/readme-images.test.ts` を書く（`../megaminx-image/test/readme-images.test.ts` と同じ形）：`docs/images/` の
  ファイルがちょうど `readmeImages` の結果だけで、中身が同じ（末尾に改行 1 つ）。**失敗することを確かめる**（まだ画像が無い）
- [ ] T029 `scripts/build-readme-images.mjs`（`dist/` と megaminx-image を読み、`readmeImages` の結果を `docs/images/` に
  書く）を作り、`npm run build:readme-images` で画像を作ってリポジトリに入れる。T028 を通す
- [ ] T030 `test/browser/scramble.spec.ts` を書いて通す（research.md の R9）：`/test/browser/blank.html` を開き、
  `<script type="importmap">{"imports":{"megaminx-image":"/node_modules/megaminx-image/dist/index.js"}}</script>` を
  入れてから `/dist/index.js` を `import()` する（page.setContent か page.evaluate で）。ブラウザ 3 種で、
  `scrambles.json`・`states.json` の一部（各 10 組。`topState` の結果を T019 と同じ作り方の 26 色と比べる）が一致すること、
  `random` を渡さない `scramble()` が 7 行の文字列を返すこと、`topState` の結果で megaminx-image の `svg()` が `<svg` で
  始まる文字列を返すことを確かめる。`npm run test:browser` を通す
- [ ] T031 `README.md`（英語）を書く（原則 IX・FR-020）：インストール、`scramble`（2 つの形式と、サイトの名前 `'new'`
  との対応、Roudai 式の説明のページ https://megaminx.roudai.net/scramble へのリンク）、乱数の渡し方（seed 付きの乱数の例）、
  `scrambleStyle`、`topState`（上面の見方と、センターが元の U の色とは限らないこと）、megaminx-image と組み合わせた
  使い方と `docs/images/` の画像、エラーの表（contracts/api.md）、版の決まり（何を変えるとメジャー版か。原則 VI）、ライセンス
- [ ] T032 quickstart.md の手順をすべて実行して、書いてあるとおりの結果になることを確かめる（原則の品質ゲートの
  `npm run build`・`npm run typecheck`・`npm test`・`npm run test:browser`・README の画像の確認を含む）。あわせて CI の
  依存の確認のコマンドを手元でも実行する。違えば quickstart.md か実装を直す

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**: 依存なし
- **Foundational（Phase 2）**: Setup のあと。すべてのストーリーの前提（T006 の表と正解データ、T010 の形式の定義、
  T011 の設定の検証）
- **US1（Phase 3）・US2（Phase 4）・US3（Phase 5）**: Foundational のあと。互いに依存しない。ただし同じファイル
  （`src/index.ts`・`src/parse.ts`・`src/validate.ts`）を触るので、並べて進めるときはそのファイルの変更だけ順に入れる
- **Polish（Phase 6）**: US1〜US3 のあと

### Within Each User Story

- テストを書き、失敗を確かめてから実装する
- 内部の部品 → 公開の関数と `src/index.ts` の export → テストを通す

### Parallel Opportunities

- Setup：T002〜T005 は並べられる（T001 のあと）
- Foundational：T007・T008・T009 は T006 と並べられる
- US1：T012・T013 は並べられる
- US3：T018・T019・T020 は並べられる
- Polish：T025・T026 は並べられる

## Parallel Example: User Story 3

```bash
# テストを並べて書く
Task: "test/state.test.ts（正解データ・置換の性質・手順を読む）"
Task: "test/top-state.test.ts（26 色・配色・エラー）"
Task: "test/cross-check.test.ts（megaminx-image との照らし合わせ 1000 通り）"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1・Phase 2 を終える
2. Phase 3（US1）を終え、正解データとの一致を確かめる
3. ここで止めても、サイトと同じスクランブルを出すパッケージとして使える（ブラウザのテストはまだ無いので
   `--pass-with-no-tests` で通る）

### Incremental Delivery

1. Setup + Foundational → 土台
2. US1 → スクランブルを作る（MVP）
3. US2 → 読む
4. US3 → 上面の状態（megaminx-image と組み合わせて画像）
5. Polish → ブラウザ・README・品質ゲート。npm への公開は依頼者が頼んだときに行う（research.md の R10）

## Notes

- 正解データ（`test/golden/`）と `src/moves-table.ts` は手で直さない。サイトが変わったら `npm run export:site` で
  書き出し直し、差分を原則 I に照らして確かめる
- タスクごと、またはまとまりごとにコミットする（コミットメッセージは日本語）
