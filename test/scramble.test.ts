// スクランブルを作る（spec の User Story 1・FR-001〜006・SC-001・SC-005）
import { afterEach, expect, test, vi } from 'vitest';
import { scramble } from '../src/index.js';
import { scrambleCases } from './helpers/golden.js';
import { sequence } from './helpers/random.js';

const CALLS = { wca: 70, roudai: 64 };

afterEach(() => {
  vi.unstubAllGlobals();
});

test('正解データ（サイトで作ったもの）が 1 文字も違わない（SC-001）', () => {
  const count = { wca: 0, roudai: 0 };
  for (const c of scrambleCases) {
    const random = sequence(c.random);
    expect(scramble({ style: c.style, random })).toBe(c.scramble);
    expect(random.calls).toBe(c.random.length);
    expect(c.random.length).toBe(CALLS[c.style]);
    count[c.style]++;
  }
  expect(count.wca).toBeGreaterThanOrEqual(100);
  expect(count.roudai).toBeGreaterThanOrEqual(100);
});

const lines = (s: string) => s.split('\n');
const MOVE = /^([RD])(\+\+|--|\+|-)$/;

function checkShape(s: string, style: 'wca' | 'roudai') {
  const rows = lines(s);
  expect(rows).toHaveLength(style === 'wca' ? 7 : 8);
  for (const row of rows) {
    const moves = row.split(' ');
    expect(moves).toHaveLength(style === 'wca' ? 11 : 9);
    const rd = moves.slice(0, -1);
    rd.forEach((m, i) => {
      const match = MOVE.exec(m);
      expect(match, m).not.toBeNull();
      expect(match![1]).toBe(i % 2 === 0 ? 'R' : 'D');
      const quarter = style === 'roudai' && (i === 2 || i === 3);
      expect(match![2].length).toBe(quarter ? 1 : 2);
    });
    const lastD = rd[rd.length - 1];
    expect(moves[moves.length - 1]).toBe(lastD.includes('+') ? 'U' : "U'");
  }
}

test('形式を指定しなければ WCA 公式（7 行）', () => {
  checkShape(scramble({ random: () => 0.3 }), 'wca');
  checkShape(scramble(), 'wca');
});

test('Roudai 式は 8 行で、各行の 3・4 手目だけが 1/5 回転', () => {
  checkShape(scramble({ style: 'roudai' }), 'roudai');
});

test('行は \\n でつなぎ、前後に空白・改行が無く、手の間は空白 1 つ', () => {
  for (const style of ['wca', 'roudai'] as const) {
    const s = scramble({ style });
    expect(s).toBe(s.trim());
    expect(s).not.toMatch(/\r| {2}|\t| \n|\n /);
  }
});

test('常に 0 → すべて時計回りで、各行の最後は U', () => {
  expect(scramble({ random: () => 0 })).toBe(Array(7).fill('R++ D++ R++ D++ R++ D++ R++ D++ R++ D++ U').join('\n'));
  expect(scramble({ style: 'roudai', random: () => 0 })).toBe(Array(8).fill('R++ D++ R+ D+ R++ D++ R++ D++ U').join('\n'));
});

test.each([0.5, 0.99])('常に %s → すべて反時計回りで、各行の最後は U\'（0.5 は「0.5 未満」に入らない）', (v) => {
  expect(scramble({ random: () => v })).toBe(Array(7).fill("R-- D-- R-- D-- R-- D-- R-- D-- R-- D-- U'").join('\n'));
  expect(scramble({ style: 'roudai', random: () => v })).toBe(Array(8).fill("R-- D-- R- D- R-- D-- R-- D-- U'").join('\n'));
});

test('乱数を呼ぶ回数は WCA 公式 70 回・Roudai 式 64 回', () => {
  for (const style of ['wca', 'roudai'] as const) {
    let calls = 0;
    scramble({ style, random: () => (calls++, 0.25) });
    expect(calls).toBe(CALLS[style]);
  }
});

test('style・random が undefined なら指定しないのと同じ', () => {
  checkShape(scramble({ style: undefined, random: undefined }), 'wca');
});

test.each([
  ['new', 'Unknown style: "new" (expected "wca" or "roudai")'],
  ['WCA', 'Unknown style: "WCA" (expected "wca" or "roudai")'],
  [5, 'Unknown style: 5 (expected "wca" or "roudai")'],
  [null, 'Unknown style: null (expected "wca" or "roudai")'],
])('知らない形式（%j）は TypeError', (style, message) => {
  expect(() => scramble({ style: style as never })).toThrow(new TypeError(message));
});

test.each([
  [0.5, '"random" must be a function (got 0.5)'],
  [null, '"random" must be a function (got null)'],
  ['x', '"random" must be a function (got "x")'],
])('関数でない random（%j）は TypeError', (random, message) => {
  expect(() => scramble({ random: random as never })).toThrow(new TypeError(message));
});

test('乱数の値が範囲外なら RangeError、数でなければ TypeError（既定の乱数に切り替えない）', () => {
  expect(() => scramble({ random: () => 1 })).toThrow(new RangeError('random() must return a number in [0, 1) (got 1)'));
  expect(() => scramble({ random: () => NaN })).toThrow(RangeError);
  expect(() => scramble({ random: () => 'a' as never })).toThrow(new TypeError('random() must return a number (got "a")'));
});

test('知らない設定の名前・オブジェクトでない設定は TypeError', () => {
  expect(() => scramble({ styles: 'wca' } as never)).toThrow(new TypeError('Unknown option: "styles"'));
  expect(() => scramble(5 as never)).toThrow(new TypeError('Options must be an object (got 5)'));
});

test('既定の乱数：形式ごとに 1 万個で、時計回りの割合が 49〜51%・重複なし（SC-005）', () => {
  for (const style of ['wca', 'roudai'] as const) {
    const seen = new Set<string>();
    let cw = 0;
    let all = 0;
    for (let i = 0; i < 10000; i++) {
      const s = scramble({ style });
      seen.add(s);
      for (const m of s.split(/\s+/)) {
        if (m[0] === 'R' || m[0] === 'D') {
          all++;
          if (m[1] === '+') cw++;
        }
      }
    }
    expect(all).toBe(10000 * CALLS[style]);
    expect(cw / all).toBeGreaterThanOrEqual(0.49);
    expect(cw / all).toBeLessThanOrEqual(0.51);
    expect(seen.size).toBe(10000);
  }
});

test('同じ乱数の列と同じ形式なら、2 回作っても同じ（FR-005）', () => {
  for (const c of scrambleCases.slice(0, 20)) {
    const a = scramble({ style: c.style, random: sequence(c.random) });
    const b = scramble({ style: c.style, random: sequence(c.random) });
    expect(a).toBe(b);
  }
});

test('crypto が無い環境では、random を渡さないと Error、渡せば動く（FR-004）', () => {
  vi.stubGlobal('crypto', undefined);
  expect(() => scramble()).toThrow(new Error('crypto.getRandomValues is not available; pass a "random" function'));
  expect(() => scramble({ style: 'roudai', random: () => 0.1 })).not.toThrow();
});
