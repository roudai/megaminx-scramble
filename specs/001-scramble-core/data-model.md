# Data Model: メガミンクスのスクランブルと、そのあとの上面の状態

## 形式（Style）

| 項目 | wca | roudai |
|---|---|---|
| 行の数 `lines` | 7 | 8 |
| 1 行の `R`・`D` の手の数 `moves` | 10 | 8 |
| 1/5 回転にする手の位置 `quarter`（0 から） | なし | 2, 3 |
| 乱数を呼ぶ回数（`lines × moves`） | 70 | 64 |

- 手の位置 `i` が偶数なら `R`、奇数なら `D`。`quarter` に入っていれば記号 1 つ（`+` / `-`）、そうでなければ 2 つ。
- 行の最後の手は、`moves - 1` 番目（最後の `D`）が `+` なら `U`、`-` なら `U'`。
- `new66`（lines 6, moves 10, quarter 0, 1, 4, 5）は、読むときに見分けてエラーにするためだけに内部で持つ。

## 手（Move）

内部では「どの回し方を何回」の組 `{ axis: 'R' | 'D' | 'U', turns: 1 | 2 | 3 | 4 }` にする（`turns` は 1/5 回転の数を
5 で割った余り）。

| 記号 | axis | turns |
|---|---|---|
| `R+` / `R++` / `R-` / `R--` | R | 1 / 2 / 4 / 3 |
| `D+` / `D++` / `D-` / `D--` | D | 1 / 2 / 4 / 3 |
| `U` / `U'` | U | 1 / 4 |

## 132 枚の状態（State）

- `state[位置] = そこにある元のステッカーの番号`（0〜131）。揃った状態は `state[i] = i`。サイトの `scramble-sim.js` と同じ。
- ステッカーの番号の付け方は `scramble-sim.js` の `ST` の順そのまま（面 `U, F, R, BR, BL, L, DR, DBR, B, DBL, DL, D` の順。
  面の中は、センターのあとに辺と角が `ST` を作るループの順に混ざって並ぶ。表は生成するので、この順を手で書くことはない）。
- 手を当てる：置換 `perm`（`perm[元の位置] = 先`）について `next[perm[i]] = state[i]`。
- サイトの `apply(identity(), m, 1)` が返す配列は `a[先] = 元の位置` で、`perm` の逆になる。書き出すときに逆にする（research.md の R2）。

## 置換の表（`src/moves-table.ts`、生成）

| 名前 | 中身 |
|---|---|
| `PERM` | `R`・`D`・`U` の 1/5 回転の置換（各 132 個の整数） |
| `FACE_OF` | ステッカーの番号 → 元の面の名前（132 個） |
| `TOP` | 上面の 26 枚の位置（Sticker order の順に、132 枚の中の番号） |
| `SITE_COMMIT` | 書き出したサイトの commit |

2/5・3/5・4/5 回転の置換は、読み込んだときに 1/5 回転を繰り返して作る。

## 上面の状態（TopState）

- `TOP[j]` の位置にある元のステッカーの面の色：`colors[j] = scheme[FACE_OF[state[TOP[j]]]]`。
- 並び順（megaminx-image の Sticker order。辺 k の側面は `[BL, L, F, R, BR][k]`）：

| 番号 | ステッカー |
|---|---|
| 0 | U のセンター |
| `1 + 2k` | U の面の、頂点 k の角（U・辺 k-1 の面・辺 k の面） |
| `2 + 2k` | U の面の、辺 k の辺 |
| `11 + 3k`・`12 + 3k`・`13 + 3k` | 辺 k の面の上の列：左の角（辺 k-1 の面との角）・辺・右の角（辺 k+1 の面との角） |

## 配色（Scheme）

- megaminx-image の `Scheme`（面の名前 → 色）。`topState` では 12 面すべての色が要る。
- 色は megaminx-image の `COLOR_CODES` のキーか `#rrggbb`（大文字・小文字とも）。16 進は小文字にして返す。
- 既定は megaminx-image の `DEFAULT_SCHEME`。

## 正解データ（`test/golden/`、生成）

| ファイル | 中身 |
|---|---|
| `scrambles.json` | `{ site: { commit }, cases: [{ style, random: number[], scramble }] }`（形式ごとに 100 組以上と境目の列） |
| `states.json` | `{ site, cases: [{ moves, state: number[132] }] }`（100 組以上） |
| `parse.json` | `{ site, cases: [{ text, style: 'wca' | 'new' | 'new66' | null }] }` |
| `face-moves.json` | `{ site, perm: { U: number[132], F: …, … } }`（12 面の 1/5 回転。照らし合わせのテスト用） |

`parse.json` の `style` はサイトの答えのまま保存し、テストで `'new'` → `'roudai'`、`'new66'`・`null` → エラーと読み替える。
