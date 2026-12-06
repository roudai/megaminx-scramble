// 形式の定義（data-model.md の「形式」。サイトの wca-scramble.js の STYLES と同じ値）
import { expect, test } from 'vitest';
import { STYLES } from '../src/styles.js';

test('wca は 7 行・10 手・1/5 回転なし', () => {
  expect(STYLES.wca).toEqual({ lines: 7, moves: 10, quarter: [] });
});

test('roudai は 8 行・8 手・3・4 手目（0 から数えて 2・3）が 1/5 回転', () => {
  expect(STYLES.roudai).toEqual({ lines: 8, moves: 8, quarter: [2, 3] });
});

test('new66 は 6 行・10 手・0・1・4・5 が 1/5 回転（読むときに見分けるためだけ）', () => {
  expect(STYLES.new66).toEqual({ lines: 6, moves: 10, quarter: [0, 1, 4, 5] });
});

test('形式は 3 つだけ', () => {
  expect(Object.keys(STYLES).sort()).toEqual(['new66', 'roudai', 'wca']);
});
