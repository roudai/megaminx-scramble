// 作る → 読む → 上面 → megaminx-image の画像、を通して確かめる（SC-004。US1〜US3 がすべて要る）
import { svg } from 'megaminx-image';
import { expect, test } from 'vitest';
import { scramble, scrambleStyle, topState } from '../src/index.js';
import { seeded } from './helpers/random.js';

test('作ったスクランブル 1 万個が、作った形式と判定され、上面の状態と画像がエラーなく作れる', () => {
  const random = seeded(4);
  const count = { wca: 0, roudai: 0 };
  for (let i = 0; i < 10000; i++) {
    const style = i % 2 === 0 ? 'wca' : 'roudai';
    count[style]++;
    const s = scramble({ style, random });
    expect(scrambleStyle(s)).toBe(style);
    const top = topState(s);
    expect(top).toHaveLength(26);
    expect(svg({ state: top }).startsWith('<svg')).toBe(true);
  }
  expect(count).toEqual({ wca: 5000, roudai: 5000 });
});
