# 公開の手順

npm への公開は、GitHub で Release を公開すると GitHub Actions（`.github/workflows/publish.yml`）が
承認待ちの版として npm に送り（`npm stage publish`）、npmjs.com で承認して出す。
npm の Trusted Publishing を使うので、トークンもワンタイムパスワードも要らない。

直接の公開（`npm publish`）を Actions に許さないのは、開発用の依存が乗っ取られたときに、承認なしで
公開されるのを防ぐため。承認には 2 段階認証が要るので、人が確かめた版だけが出る。

手順は [megaminx-image](https://github.com/roudai/megaminx-image/blob/main/docs/releasing.md) と同じ。

## 0. 初めて公開するとき（1.0.0）

Trusted Publisher は npmjs.com のパッケージの Settings で登録するので、パッケージがまだ無いうちは
登録できない。最初の版だけは手元から出し、そのあと Trusted Publisher を登録する。

`publish.yml` が main に入る前に済ませる。入ったあとに `v1.0.0` の Release を作ると、Actions の
「Publish」が動き、1.0.0 はもう npm にあるので失敗する（`release` のイベントは、タグのコミットにある
ワークフローで動く）。

1. 手元の main を最新にし、`git status` で変更が無いことを確かめてから、中身を確かめる。

   ```sh
   npm ci
   rm -rf dist && npm run build
   npm pack --dry-run
   ```

   `dist/`・`LICENSE`・`README.md`・`README.ja.md`・`package.json` だけが入っていることを見る
   （`README.ja.md` は `files` に無いが、npm が README として自動で入れる）。
2. 手元から公開する（[手で公開する](#手で公開する)）。`prepublishOnly` で、ビルド・型の確認・テストが走る。
3. [3. 公開したあとの確認](#3-公開したあとの確認)をする。
4. GitHub で、公開したものと同じ main のコミットに Release `v1.0.0` を作る。説明は英語で書く（原則 IX）。
5. npmjs.com の megaminx-scramble の Settings → Trusted Publisher を、[下の表](#trusted-publisher-の設定)
   のとおりに登録する。
6. `publish.yml` を main に入れる。

2 つめの版からは、次の「1. バージョンを決める」からの手順で出す。

## 1. バージョンを決める

セマンティック バージョニングに従う（README の「Versioning」、原則 VI）。

| 変更 | 上げる桁 | 例 |
|---|---|---|
| 公開の API・同じ乱数の列から出るスクランブル（乱数の使い方を含む）・上面の 26 枚の並び順・既定の配色を変えた | メジャー | 1.2.3 → 2.0.0 |
| 互換のある機能を足した（オプション・関数など） | マイナー | 1.2.3 → 1.3.0 |
| 不具合を直しただけ（出力が正しくなる方向） | パッチ | 1.2.3 → 1.2.4 |

テストの正解ファイル（`test/golden/`）が変わる変更は、出力の変更である。メジャーかどうかの目安にする。
このパッケージの不具合でサイト（Megaminx Image Editor）と結果が合わなかったのを直すときは、パッチでよい
（原則 I）。サイトの側が変わったのに合わせて、同じ乱数から出るスクランブルや状態が変わるときはメジャー。

## 2. 公開する

1. ブランチで `package.json` の `version` を上げる（`npm version <新しい番号> --no-git-tag-version`）。
   `package-lock.json` も一緒に変わる。
2. PR を作り、CI が通ったら main にマージする。
3. GitHub で Release を作る。
   - タグ：`v<新しい番号>`（例：`v1.1.0`）。対象は main
   - 説明：変わったことを英語で書く（公開の文書なので。原則 IX）
4. Release を公開すると Actions の「Publish」が動く。
   - タグと `package.json` の `version` が違えば、公開せずに止まる
   - `prepublishOnly` で、ビルド・型の確認・テストが走る
5. npmjs.com で承認待ちの版を承認する（2 段階認証が要る）。承認するまで、その版はインストールできない。
   承認すると「Successfully published megaminx-scramble@…」のメールが届く。手元から
   `npm stage list megaminx-scramble` で承認待ちの版を見て、`npm stage approve <stage-id>` で承認することもできる

## 3. 公開したあとの確認

```sh
npm view megaminx-scramble dist-tags versions
```

`latest` が新しい番号になっていることを見る。公開の直後は、本体のダウンロードが数分 404 になることがある。
そのあと空のフォルダで入れて試す（`26` と出れば、依存の megaminx-image まで読めている）。

```sh
npm install megaminx-scramble@<新しい番号>
node -e "import('megaminx-scramble').then(m => console.log(m.topState(m.scramble()).length))"
```

## 4. うまくいかないとき

### Actions が「Tag … does not match package.json version …」で止まった

Release のタグと `version` が違う。Release とタグを消し、正しいタグで作り直す。

### Actions の `npm stage publish` が認証のエラーで失敗した

npmjs.com のパッケージの Settings → Trusted Publisher の設定を確かめる（[下の表](#trusted-publisher-の設定)）。

### ワークフローを直してから、もう一度公開したい

失敗した実行の「再実行」は、Release のタグの時点の `publish.yml` で動く。ワークフローを直したときは、
直したものを main にマージしてから、GitHub の Release とタグを消して作り直す（npm にまだ出ていない版に限る）。

### 手で公開する

Actions が使えないとき（と、初めての公開）は、手元の main で公開できる。

```sh
npm login
npm publish
```

アカウントの 2 段階認証が要る（メールの確認コードでは公開できない。パスキーか認証アプリ）。
パスキーなら、表示される URL をブラウザで開いて認証する。

## Trusted Publisher の設定

npmjs.com のパッケージの Settings → Trusted Publisher に登録する値。

| 項目 | 値 |
|---|---|
| Publisher | GitHub Actions |
| Organization or user | `roudai` |
| Repository | `megaminx-scramble` |
| Workflow filename | `publish.yml` |
| Environment | 空欄 |
| Allowed actions | 「Allow npm publish」「Allow npm dist-tag」とも外す（`npm stage publish` はいつでも許される） |

ワークフローのファイル名を変えたら、ここも変える。

## 注意

- 一度公開した番号は二度と使えない。取り消し（`npm unpublish`）できるのは公開から 72 時間以内だけ。
  間違えたら、取り消すより次の番号で直したものを出す方が安全。
- 初めて公開したとき、段階的な公開で `0.0.0-stage` という仮の版ができ、本当の版（1.0.0）が見えるまでの
  数分のあいだは `latest` もそれを指す。本当の版が出れば `latest` はそちらに移る。
