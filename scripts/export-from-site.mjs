// サイト（MegaminxImageEditor）のコードを直接動かして、置換の表と正解データを書き出す（research.md の R2・R3・R4）。
//   SITE_REPO=../MegaminxImageEditor node scripts/export-from-site.mjs
// 書き出すもの：
//   src/moves-table.ts          R・D・U の 1/5 回転の置換、ステッカーの面、上面の 26 枚の位置
//   test/golden/face-moves.json 12 面の 1/5 回転の置換（megaminx-image との照らし合わせのテスト用）
//   test/golden/scrambles.json  乱数の列と、サイトで作ったスクランブル
//   test/golden/states.json     手順と、サイトで当てた 132 枚の状態
//   test/golden/parse.json      文字列と、サイトの styleOf の答え
// 正解データは手で直さない。サイトが変わったら書き出し直す（原則 I）。
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = resolve(ROOT, process.env.SITE_REPO ?? '../MegaminxImageEditor');
const require = createRequire(join(SITE, 'package.json'));

const W = require(join(SITE, 'js/wca-scramble.js'));
const S = require(join(SITE, 'tools/scramble-sim.js'));
const commit = execFileSync('git', ['-C', SITE, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const site = { repo: 'roudai/MegaminxImageEditor', commit };

// ---- 決まった種の擬似乱数（mulberry32）----
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 置換 ----
// サイトの apply(identity(), m, n) は a[先] = 元の位置。perm[元の位置] = 先 にするため逆にする
const N = S.ST.length;
function permOf(move) {
  const a = S.apply(S.identity(), move, 1);
  const perm = new Array(N);
  a.forEach((from, to) => {
    perm[from] = to;
  });
  return perm;
}
function applyPerm(state, perm, turns) {
  let s = state;
  for (let t = 0; t < turns; t++) {
    const next = new Array(N);
    for (let i = 0; i < N; i++) next[perm[i]] = s[i];
    s = next;
  }
  return s;
}

const PERM = { R: permOf('R'), D: permOf('D'), U: permOf('U') };
const FACES = ['U', 'F', 'R', 'BR', 'BL', 'L', 'DR', 'DBR', 'B', 'DBL', 'DL', 'D'];
const FACE_PERM = Object.fromEntries(FACES.map((f) => [f, permOf('f' + f)]));
const FACE_OF = S.ST.map((s) => s.face);

// ---- 上面の 26 枚（research.md の R3。辺 k の側面は [BL, L, F, R, BR][k]）----
const EDGE = ['BL', 'L', 'F', 'R', 'BR'];
const keyOf = (faces) => faces.slice().sort().join(',');
function stickerAt(face, key) {
  const i = S.ST.findIndex((s) => s.face === face && s.key === key);
  if (i < 0) throw new Error(`No sticker: ${face} ${key}`);
  return i;
}
const TOP = [stickerAt('U', 'c')];
for (let k = 0; k < 5; k++) {
  TOP.push(stickerAt('U', keyOf(['U', EDGE[(k + 4) % 5], EDGE[k]]))); // 1 + 2k：頂点 k の角
  TOP.push(stickerAt('U', keyOf(['U', EDGE[k]]))); //                    2 + 2k：辺 k
}
for (let k = 0; k < 5; k++) {
  const f = EDGE[k];
  const left = EDGE[(k + 4) % 5];
  const right = EDGE[(k + 1) % 5];
  TOP.push(stickerAt(f, keyOf([f, 'U', left])), stickerAt(f, keyOf([f, 'U'])), stickerAt(f, keyOf([f, 'U', right])));
}

// ---- 確かめる：表で当てた結果がサイトの apply と同じ。違えば書き出さずに止まる ----
{
  const rand = mulberry32(1);
  let start = S.identity();
  for (let i = 0; i < 200; i++) start = S.apply(start, 'f' + FACES[Math.floor(rand() * 12)], 1 + Math.floor(rand() * 4));
  const check = (name, perm) => {
    for (let n = 1; n <= 4; n++) {
      const want = S.apply(start, name, n);
      const got = applyPerm(start, perm, n);
      if (JSON.stringify(want) !== JSON.stringify(got)) throw new Error(`Table differs from the site: ${name} x${n}`);
    }
  };
  check('R', PERM.R);
  check('D', PERM.D);
  check('U', PERM.U);
  FACES.forEach((f) => check('f' + f, FACE_PERM[f]));
  if (TOP.length !== 26 || new Set(TOP).size !== 26) throw new Error('TOP must be 26 different stickers');
}

// ---- スクランブル ----
const SITE_STYLE = { wca: 'wca', roudai: 'new' };
function siteScramble(style, next) {
  const random = [];
  const scramble = W.megaminx(() => {
    const v = next();
    random.push(v);
    return v;
  }, SITE_STYLE[style]);
  return { style, random, scramble };
}
const scrambleCases = [];
for (const style of ['wca', 'roudai']) {
  for (let seed = 1; seed <= 120; seed++) scrambleCases.push(siteScramble(style, mulberry32(seed * 7919 + (style === 'wca' ? 0 : 1))));
  for (const v of [0, 0.5, 0.4999999, 0.99]) scrambleCases.push(siteScramble(style, () => v));
  let flip = false;
  scrambleCases.push(
    siteScramble(style, () => {
      flip = !flip;
      return flip ? 0 : 0.99;
    }),
  );
}

// ---- 手順と状態 ----
const MOVE = {
  'R++': ['R', 2], 'R--': ['R', -2], 'R+': ['R', 1], 'R-': ['R', -1],
  'D++': ['D', 2], 'D--': ['D', -2], 'D+': ['D', 1], 'D-': ['D', -1],
  U: ['U', 1], "U'": ['U', -1],
};
const MOVE_NAMES = Object.keys(MOVE);
function siteState(moves) {
  let st = S.identity();
  moves
    .split(/\s+/)
    .filter(Boolean)
    .forEach((m) => {
      const [axis, n] = MOVE[m];
      st = S.apply(st, axis, n);
    });
  return st;
}
const stateMoves = ['', 'R++', 'R+', 'D+ U', "D+ U'", 'U', "U'", 'R++ R--', 'D++ D++ D+'];
const wcaTexts = scrambleCases.filter((c) => c.style === 'wca').slice(0, 30);
const roudaiTexts = scrambleCases.filter((c) => c.style === 'roudai').slice(0, 30);
[...wcaTexts, ...roudaiTexts].forEach((c) => stateMoves.push(c.scramble));
{
  const rand = mulberry32(2);
  const noU = MOVE_NAMES.filter((m) => m[0] !== 'U');
  for (let i = 0; i < 20; i++) {
    const n = 1 + Math.floor(rand() * 30);
    stateMoves.push(Array.from({ length: n }, () => noU[Math.floor(rand() * noU.length)]).join(' '));
  }
  for (let i = 0; i < 40; i++) {
    const n = 1 + Math.floor(rand() * 40);
    stateMoves.push(Array.from({ length: n }, () => MOVE_NAMES[Math.floor(rand() * MOVE_NAMES.length)]).join(' '));
  }
  // 10 種類すべてが入っていることを確かめる
  const used = new Set(stateMoves.join(' ').split(/\s+/).filter(Boolean));
  MOVE_NAMES.forEach((m) => {
    if (!used.has(m)) throw new Error(`Move not used in states: ${m}`);
  });
}
const stateCases = stateMoves.map((moves) => ({ moves, state: siteState(moves) }));

// ---- 読む ----
const wca = wcaTexts[0].scramble;
const roudai = roudaiTexts[0].scramble;
const wcaLines = wca.split('\n');
const roudaiLines = roudai.split('\n');
const replaceLine = (lines, i, f) => lines.map((l, j) => (j === i ? f(l) : l)).join('\n');
const new66 = W.decode('AAAAAAAAAAA'); // 11 文字の記録は前の新方式（6 行）
const parseTexts = [
  ...wcaTexts.slice(0, 5).map((c) => c.scramble),
  ...roudaiTexts.slice(0, 5).map((c) => c.scramble),
  `  \n\n${wca}\n \n`,
  wcaLines.map((l) => l + '   ').join('\n'),
  wca.replace(/ /g, '  '),
  wca.replace(/ /g, '\t'),
  wca.replace(/ /g, '　'),
  wca.replace(/\n/g, '\r\n'),
  roudai.replace(/\n/g, '\r\n'),
  roudai.replace(/ /g, ' \t '),
  wca.replace('\n', '\n\n'),
  '',
  '   \n  ',
  wcaLines.slice(0, 6).join('\n'),
  [...wcaLines, wcaLines[0]].join('\n'),
  wcaLines.slice(0, 5).join('\n'),
  replaceLine(wcaLines, 2, (l) => l.replace(/ U'?$/, '')),
  replaceLine(wcaLines, 2, (l) => l.split(' ').slice(2).join(' ')),
  replaceLine(roudaiLines, 0, (l) => l.replace(/^(\S+ \S+ )R[+-] /, '$1R++ ')),
  replaceLine(roudaiLines, 3, (l) => l.replace(/U'?$/, (u) => (u === 'U' ? "U'" : 'U'))),
  replaceLine(wcaLines, 0, (l) => l.replace(/U'?$/, (u) => (u === 'U' ? "U'" : 'U'))),
  new66,
  wca.toLowerCase(),
  wca.replace('R++', 'R+++'),
  wca.replace(/\n/g, ' '),
];
const parseCases = parseTexts.map((text) => ({ text, style: W.styleOf(text) }));

// ---- 書き出す ----
const oneLine = (cases) => '[\n' + cases.map((c) => '    ' + JSON.stringify(c)).join(',\n') + '\n  ]';
function writeGolden(name, body) {
  const dir = join(ROOT, 'test/golden');
  mkdirSync(dir, { recursive: true });
  const fields = Object.entries(body).map(([k, v]) => `  ${JSON.stringify(k)}: ${Array.isArray(v) ? oneLine(v) : JSON.stringify(v)}`);
  writeFileSync(join(dir, name), '{\n' + fields.join(',\n') + '\n}\n');
}
const arr = (a) => '[' + a.map((x) => JSON.stringify(x)).join(', ') + ']';
const table = `// 生成：scripts/export-from-site.mjs（サイト ${site.repo} の ${commit}）。手で直さない。
// サイトの tools/scramble-sim.js の 132 枚のステッカーについての表（research.md の R2・R3、data-model.md）。
import type { Face } from 'megaminx-image';

/** 書き出したサイトの commit */
export const SITE_COMMIT = ${JSON.stringify(commit)};

/** R・D・U の 1/5 回転の置換（perm[元の位置] = 先） */
export const PERM: { readonly R: readonly number[]; readonly D: readonly number[]; readonly U: readonly number[] } = {
  R: ${arr(PERM.R)},
  D: ${arr(PERM.D)},
  U: ${arr(PERM.U)},
};

/** ステッカーの番号 → 元の面 */
export const FACE_OF: readonly Face[] = ${arr(FACE_OF)};

/** 上面の 26 枚の位置（megaminx-image の Sticker order の順） */
export const TOP: readonly number[] = ${arr(TOP)};
`;
writeFileSync(join(ROOT, 'src/moves-table.ts'), table);
writeGolden('face-moves.json', { site, perm: FACE_PERM });
writeGolden('scrambles.json', { site, cases: scrambleCases });
writeGolden('states.json', { site, cases: stateCases });
writeGolden('parse.json', { site, cases: parseCases });
console.log(
  `書き出した（サイト ${commit.slice(0, 7)}）：スクランブル ${scrambleCases.length} 組・状態 ${stateCases.length} 組・読む ${parseCases.length} 件`,
);
