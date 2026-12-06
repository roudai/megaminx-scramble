// 132 枚の状態と、上面の 26 色（data-model.md、contracts/api.md の topState）。
// 状態は state[位置] = そこにある元のステッカーの番号（サイトの tools/scramble-sim.js と同じ）。
import { DEFAULT_SCHEME, type Color, type Face, type Scheme } from 'megaminx-image';
import { FACE_OF, PERM, TOP } from './moves-table.js';
import { parseMoves, type Move } from './parse.js';
import { checkOptions, normalizeScheme, show } from './validate.js';

/** topState の設定 */
export interface TopStateOptions {
  /** 12 面すべての色。既定は megaminx-image の DEFAULT_SCHEME（足し合わせず置き換える） */
  scheme?: Scheme;
}

/** 上面の 26 色（megaminx-image の Sticker order）。megaminx-image の state にそのまま渡せる */
export type TopState = Color[];

const SIZE = FACE_OF.length;

/** 揃った状態 */
export function solved(): number[] {
  return Array.from({ length: SIZE }, (_, i) => i);
}

/** 置換 perm（perm[元の位置] = 先）を turns 回当てる */
export function applyPerm(state: readonly number[], perm: readonly number[], turns: number): number[] {
  let s = state.slice();
  for (let t = 0; t < turns; t++) {
    const next = new Array<number>(SIZE);
    for (let i = 0; i < SIZE; i++) next[perm[i]] = s[i];
    s = next;
  }
  return s;
}

/** perm を k 回繰り返した置換 */
function power(perm: readonly number[], k: number): number[] {
  return applyPerm(solved(), perm, k).reduce<number[]>((p, from, to) => {
    p[from] = to;
    return p;
  }, new Array<number>(SIZE));
}

// R・D・U の 1〜4 回の置換を、読み込んだときに作っておく（サイトの MOVES と同じ考え方）
const POWERS = {
  R: [1, 2, 3, 4].map((k) => power(PERM.R, k)),
  D: [1, 2, 3, 4].map((k) => power(PERM.D, k)),
  U: [1, 2, 3, 4].map((k) => power(PERM.U, k)),
};

/** 手の列を当てる */
export function applyMoves(state: readonly number[], moves: readonly Move[]): number[] {
  let s = state.slice();
  for (const m of moves) s = applyPerm(s, POWERS[m.axis][m.turns - 1], 1);
  return s;
}

/** 状態から上面の 26 色を取り出す */
export function topColors(state: readonly number[], scheme: Readonly<Record<Face, Color>>): Color[] {
  return TOP.map((p) => scheme[FACE_OF[state[p]]]);
}

/** Pochmann 記法の手順を揃った状態に当てた、上面の 26 色 */
export function topState(moves: string, options?: TopStateOptions): TopState {
  if (typeof moves !== 'string') throw new TypeError(`Moves must be a string (got ${show(moves)})`);
  const opts = checkOptions(options, ['scheme']);
  const scheme = normalizeScheme('scheme' in opts ? opts.scheme : DEFAULT_SCHEME);
  return topColors(applyMoves(solved(), parseMoves(moves)), scheme);
}
