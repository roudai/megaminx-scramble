// 手順を読み、132 枚の状態に当てる（spec の User Story 3・FR-011・FR-012・FR-015、contracts/notation.md）
import { expect, test } from 'vitest';
import { PERM } from '../src/moves-table.js';
import { parseMoves } from '../src/parse.js';
import { applyMoves, applyPerm, solved } from '../src/state.js';
import { stateCases } from './helpers/golden.js';

test('正解データ（サイトの scramble-sim.js で当てた状態）と 132 枚が一致する', () => {
  expect(stateCases.length).toBeGreaterThanOrEqual(100);
  for (const c of stateCases) {
    expect(applyMoves(solved(), parseMoves(c.moves)), JSON.stringify(c.moves)).toEqual(c.state);
  }
});

test('揃った状態は 0〜131 の並び', () => {
  expect(solved()).toEqual(Array.from({ length: 132 }, (_, i) => i));
});

const fixed = (perm: readonly number[]) => perm.flatMap((to, from) => (to === from ? [from] : []));

test.each(['R', 'D', 'U'] as const)('%s の置換は 0〜131 の並べ替えで、5 回当てると元に戻る', (axis) => {
  const perm = PERM[axis];
  expect([...perm].sort((a, b) => a - b)).toEqual(solved());
  const start = applyMoves(solved(), parseMoves('R++ D- U R+ D++'));
  expect(applyPerm(start, perm, 5)).toEqual(start);
  expect(applyPerm(start, perm, 0)).toEqual(start);
  expect(applyPerm(applyPerm(start, perm, 2), perm, 3)).toEqual(start);
});

// 層は 26 枚（その面の 11 枚と、まわりの面に出ている 15 枚）。回転の軸の上にある反対側のセンター 1 枚も動かない
test('R は L 層を、D は U 層を、U は U 層以外を動かさない（軸の上の反対側のセンターも動かない）', () => {
  expect(fixed(PERM.R)).toHaveLength(26 + 1); // L 層 + DBR のセンター
  expect(fixed(PERM.D)).toHaveLength(26 + 1); // U 層 + D のセンター
  expect(fixed(PERM.U)).toHaveLength(106 + 1); // U 層以外 + U のセンター
  // R と D の両方で動かないのは、U と L の両方に属する 3 個のピース（8 枚）
  expect(fixed(PERM.R).filter((p) => PERM.D[p] === p)).toHaveLength(8);
});

test.each([
  ['R+', 'R', 1],
  ['R++', 'R', 2],
  ['R--', 'R', 3],
  ['R-', 'R', 4],
  ['D+', 'D', 1],
  ['D++', 'D', 2],
  ['D--', 'D', 3],
  ['D-', 'D', 4],
  ['U', 'U', 1],
  ["U'", 'U', 4],
])('%s は %s を %i 回', (text, axis, turns) => {
  expect(parseMoves(text)).toEqual([{ axis, turns }]);
});

test('空・空白だけは手が 0 個', () => {
  expect(parseMoves('')).toEqual([]);
  expect(parseMoves(' \n\t　 ')).toEqual([]);
});

test('改行・タブ・全角の空白・CRLF で区切れる', () => {
  expect(parseMoves(" R++\nD-\tU'　R+\r\nU ")).toEqual([
    { axis: 'R', turns: 2 },
    { axis: 'D', turns: 4 },
    { axis: 'U', turns: 4 },
    { axis: 'R', turns: 1 },
    { axis: 'U', turns: 1 },
  ]);
});

test.each([
  ['R2', 'R2', 0],
  ['U2', 'U2', 0],
  ['U1', 'U1', 0],
  ['R+++', 'R+++', 0],
  ['r++', 'r++', 0],
  ['F', 'F', 0],
  ['R＋＋', 'R＋＋', 0],
  ['U’', 'U’', 0],
  ['R++D--', 'R++D--', 0],
  ["R U R'", 'R', 0],
  ['R++ D-- R2 U', 'R2', 8],
  ['  \n R++  x', 'x', 9],
])('読めない手（%j）は SyntaxError（手と、元の文字列の 0 から数えた位置）', (text, move, position) => {
  expect(() => parseMoves(text)).toThrow(new SyntaxError(`Invalid move: ${JSON.stringify(move)} (at position ${position})`));
});
