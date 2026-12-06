# Research: メガミンクスのスクランブルと、そのあとの上面の状態

Technical Context に「要確認」は無い。決めたことと理由を残す。

## R1. スクランブルを作る処理はサイトを書き写す

- **Decision**: `wca-scramble.js` の `megaminx()` と `lineText()` を TypeScript に書き写す。形式の定義は
  `wca: { lines: 7, moves: 10, quarter: [] }`、`roudai: { lines: 8, moves: 8, quarter: [2, 3] }`（0 から数えた手の位置）。
- **Rationale**: 短く（30 行ほど）、書き写したものを正解データで確かめるのがいちばん確実。サイトのコードを実行時に
  読み込む形は、依存を増やせない（原則 III）ので取れない。
- **Alternatives considered**: サイトのファイルをそのまま同梱する → CommonJS と UMD の形で、`render` など要らないもの
  まで入る（原則 VIII）。

## R2. 手を当てる計算は、サイトから書き出した置換の表で行う

- **Decision**: `scripts/export-from-site.mjs` で `scramble-sim.js` を読み込み、`R`・`D`・`U` の 1/5 回転を揃った状態に
  当てた結果から、132 枚の置換（`perm[元の位置] = 先`）を取り出して `src/moves-table.ts` に書き出す。`scramble-sim.js` は
  置換の表（`MOVES`）を公開していないので `apply(identity(), m, 1)` を使うが、その結果は `a[先] = 元の位置` の形（`perm` の
  逆）なので、`perm[a[j]] = j` で逆にしてから書き出す（逆にした表で当てるとサイトの `apply` と同じになることを確かめた）。
  面の回転（`test/golden/face-moves.json`）も同じく逆にして書き出す。書き出したあと、スクリプトの中で「表で当てた結果が
  サイトの `apply` と同じ」ことを全部の手で確かめ、違えば止まる。2/5 回転や
  逆向きは、実行時に置換を繰り返して作る（サイトの `MOVES` と同じ考え方）。各ステッカーの元の面（`ST[i].face`）も
  書き出す。
- **Rationale**: サイトの幾何の計算（三角関数・`1e-6` の誤差での位置の照合）を書き写さずに済み、どの環境でも同じ
  整数の計算になる。表は生成するので、サイトと違う値を手で書く心配が無い。megaminx-image も座標を表にしている。
- **Alternatives considered**: 幾何の計算を書き写す（60 行ほど）→ 動かすたびに浮動小数点の計算をし、環境の違いを
  気にすることになる。結果は表と同じなので、表のほうが単純。

## R3. 132 枚から上面の 26 枚への対応

- **Decision**: megaminx-image の並び順（頂点 0 が上、反時計回り、辺 2 が F）と、`scramble-sim.js` の面の配置
  （上から見て F が下、反時計回りに F・R・BR・BL・L）から、辺 k の側面を `[BL, L, F, R, BR][k]` とする。
  - 0：U のセンター
  - `1 + 2k`：U の面の、頂点 k の角（U と、辺 k-1 の面と、辺 k の面の角）
  - `2 + 2k`：U の面の、辺 k の辺（U と辺 k の面の辺）
  - `11 + 3k`・`12 + 3k`・`13 + 3k`：辺 k の面の、左の角（辺 k-1 の面との角）・辺（U との辺）・右の角（辺 k+1 の面との角）

  この 26 個のステッカーの番号も `export-from-site.mjs` で求めて `src/moves-table.ts` に書き出す。
- **Rationale**: 下調べとして、サイトの `scramble-sim.js` の面の回転（`fU`・`fF` など 12 面）をランダムに 1〜25 手
  並べた 1000 通りで、この対応で取り出した 26 色と megaminx-image の `stickerColors({ alg })` を比べ、すべて一致した。
  面の名前・回す向き（その面から見て時計回り）・下の面の配置（DR が F と R の間など）も両方で同じと分かった。
- **Alternatives considered**: 対応を手で書く → 間違えやすい。照らし合わせのテスト（原則 IV）は、どちらの場合も要る。

## R4. 正解データの書き出し

- **Decision**: `SITE_REPO=../MegaminxImageEditor node scripts/export-from-site.mjs` で次を書き出す。どれも書き出した
  サイトの commit を持つ。手で直さない。
  - `test/golden/scrambles.json`：形式ごとに 100 組以上の「乱数の列（数の配列）とスクランブル」。乱数の列は
    スクリプトの中の決まった種の擬似乱数で作り、数そのものを保存する（テストが擬似乱数の作り方に頼らない）。境目の
    列（全部 0、全部 0.5、全部 0.99…）も入れる。サイトの `megaminx(random, 'wca' | 'new')` で作る。
  - `test/golden/states.json`：100 組以上の「手順と、132 枚の状態」。手順は、両方の形式のスクランブル、`U` を含まない
    手順、`D+ U`・`D+ U'` のような短い手順、空の手順など。サイトの `apply()` で 1 手ずつ当てる（`scramble()` は乱数を
    自分で引くので使わない）。
  - `test/golden/parse.json`：境目の文字列と、サイトの `styleOf` の結果（`'wca'`・`'new'`・`'new66'`・`null`）。
    空白の揺れ・CRLF・タブ・全角の空白・途中の空行・手の綴りの違いなどを含む。
  - `test/golden/face-moves.json`：12 面の面の回転（1/5）の置換。照らし合わせのテストだけで使う。
- **Rationale**: megaminx-image と同じやり方。生成した結果をリポジトリに入れれば、サイトが無くてもテストできる。
- **Alternatives considered**: テストの中でサイトのコードを直接動かす → CI にサイトのリポジトリが要る。

## R5. 乱数

- **Decision**: `random` は 1 手ごとに 1 回呼び、返った値を確かめる（`typeof === 'number'`、`0 <= v < 1`。`NaN` は
  この比べ方で外れる）。外れたら `RangeError`（数でなければ `TypeError`）。既定の乱数は `globalThis.crypto` の
  `getRandomValues(new Uint32Array(1))[0] / 4294967296`。`globalThis.crypto?.getRandomValues` が関数でなければ、
  スクランブルを作るときに `Error` を投げる（読み込んだときではない。`random` を渡す人は困らないように）。
- **Rationale**: サイトと同じ値の作り方。Node.js 22.12 以上では `globalThis.crypto` が常にある。
- **Alternatives considered**: 1 回で 70 個まとめて乱数を取る → サイトと呼ぶ回数・順番が変わる（原則 II）。

## R6. 配色と色

- **Decision**: 配色は megaminx-image の `Scheme` の形で受け取り、12 面すべてに色があることを確かめる。色は
  `COLOR_CODES` のキー（1 文字の色のコード）か `/^#[0-9a-fA-F]{6}$/` で、16 進は小文字にして返す。エラーの文は
  megaminx-image にそろえる（`Unknown face: "FR"`、`Unknown color: "orange"`、`No color set for face: DR`）。
  既定は `DEFAULT_SCHEME`。12 面の一覧は `Object.keys(DEFAULT_SCHEME)` から得る（megaminx-image は面の一覧を公開して
  いないが、ここで面の名前を書き並べると二重に持つことになる）。
- **Rationale**: 色のコードの表は megaminx-image の `COLOR_CODES` を使うので、同じ表を持たない（原則 III）。
  megaminx-image の色の検証の関数は公開されていないので、同じ決まりをこちらで確かめる。
- **Alternatives considered**: 色を確かめずに megaminx-image に任せる → `topState` だけ使う人に、知らない色が
  そのまま返る（原則 VII）。

## R7. エラーの型

- **Decision**: megaminx-image と同じく、標準のエラーの型を使う。
  - `TypeError`：型の違い（文字列でない手順、関数でない `random`、オブジェクトでない設定・配色）、知らない設定の名前、
    知らない形式の名前、知らない面・色、色の無い面
  - `RangeError`：0 以上 1 未満でない乱数の値
  - `SyntaxError`：読めない手（位置つき）、どちらの形式にも合わないスクランブルの文字列（行の番号つき）、`new66`
  - `Error`：`crypto.getRandomValues` が無い
- **Rationale**: 独自のエラーの型を作らず、公開の面を小さくする（原則 VI）。
- **Alternatives considered**: 独自のエラーの型 → 公開するものが増える。

## R8. README の画像

- **Decision**: `scripts/build-readme-images.mjs` で、決まった乱数の列のスクランブル（両方の形式）を `topState` に
  渡し、megaminx-image の `svg({ state })` で `docs/images/` に SVG を書く。CI で作り直して `git diff --exit-code` で
  変わらないことを確かめる。
- **Rationale**: 原則 IX（例の画像は作り直せる）。megaminx-image と同じやり方。

## R9. 開発の道具と形

- **Decision**: megaminx-image と同じ。`tsc -p tsconfig.build.json` で `dist/` に JS と `.d.ts`、`vitest`、
  `"type": "module"`、`exports` は `"."` と `"./package.json"` だけ、`"sideEffects": false`、`engines.node >= 22.12`。
  CI は Node.js 22 と 24 で build・typecheck・test・依存の確認・ブラウザのテスト・README の画像の確認。
  `megaminx-image` は `dependencies` に `^1.2.0`（今の版。`DEFAULT_SCHEME`・`COLOR_CODES`・`stickerColors` がある）。
- ブラウザのテストは、megaminx-image と同じく小さな静的サーバーでページを開く。`dist/index.js` は
  `import … from 'megaminx-image'`（裸の名前）を含むので、テストのページに `<script type="importmap">` を置き、
  `megaminx-image` を `node_modules/megaminx-image/dist/index.js` に向ける（バンドラーは入れない）。ブラウザでは、
  正解データの一部（スクランブル・状態）の一致と、`random` を渡さない `scramble()`（ブラウザの `crypto`）が動くことを
  確かめる。
- **Rationale**: 同じ作者の 2 つのパッケージで道具をそろえると、覚えることが減る。
- **Alternatives considered**: `peerDependencies` にする → 依頼者が `dependencies` と決めている。

## R10. 公開の名前と最初の版

- **Decision**: `scramble(options?)`・`scrambleStyle(text)`・`topState(moves, options?)` と、型 `ScrambleStyle`・
  `ScrambleOptions`・`TopStateOptions`・`TopState`。megaminx-image の `Color`・`Scheme` の型はそちらから使う
  （再び export しない）。最初の版は 1.0.0。npm への公開は、依頼者が頼んだときに行う。
- **Rationale**: `topState` は megaminx-image の `state` オプションに渡すものだと名前で分かる。`scrambleStyle` は
  返すものが形式だけなので、`parse` より名前が合う。
- **Alternatives considered**: `parseScramble` → 手の列を返すように読める。`stickerColorsAfter` → 長い。
