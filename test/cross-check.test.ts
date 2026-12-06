// megaminx-image との照らし合わせ（原則 IV・SC-003）。
// 面の回転（サイトの scramble-sim.js の fU など。face-moves.json）を並べた手順を内部の状態に当てて取り出した 26 色が、
// 同じ手順を megaminx-image の記法にした stickerColors({ alg }) と一致することを確かめる。
// U だけの手順では上面の 11 枚が同じ色になり並び順の取り違えが見えないので、12 面すべてを使う。
import { DEFAULT_SCHEME, stickerColors } from 'megaminx-image';
import { expect, test } from 'vitest';
import { applyPerm, solved, topColors } from '../src/state.js';
import { faceMoves } from './helpers/golden.js';
import { seeded } from './helpers/random.js';

const FACES = ['U', 'F', 'R', 'BR', 'BL', 'L', 'DR', 'DBR', 'B', 'DBL', 'DL', 'D'];
const NOTATION = ['', '', '2', "2'", "'"]; // 1 回 X・2 回 X2・3 回 X2'・4 回 X'

test('face-moves.json に 12 面がそろっている', () => {
  expect(Object.keys(faceMoves).sort()).toEqual([...FACES].sort());
});

test('面の回転を並べた 1000 通りの手順で、26 色が megaminx-image と一致する（SC-003）', () => {
  const rand = seeded(20261206);
  const used = new Set<string>();
  for (let t = 0; t < 1000; t++) {
    let state = solved();
    const alg: string[] = [];
    const n = 1 + Math.floor(rand() * 25);
    for (let i = 0; i < n; i++) {
      const face = FACES[Math.floor(rand() * 12)];
      const turns = 1 + Math.floor(rand() * 4);
      state = applyPerm(state, faceMoves[face], turns);
      alg.push(face + NOTATION[turns]);
      used.add(face);
    }
    expect(topColors(state, DEFAULT_SCHEME), alg.join(' ')).toEqual(stickerColors({ alg: alg.join(' ') }));
  }
  expect(used.size).toBe(12);
});
