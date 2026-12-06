// 上面の状態（spec の User Story 3・FR-011〜015・SC-002、contracts/api.md）
import { COLOR_CODES, DEFAULT_SCHEME, stickerColors, svg } from 'megaminx-image';
import { expect, test } from 'vitest';
import { topState } from '../src/index.js';
import { FACE_OF, PERM, TOP } from '../src/moves-table.js';
import { scrambleCases, stateCases } from './helpers/golden.js';

test('正解データの状態から作った 26 色と一致する（SC-002）', () => {
  for (const c of stateCases) {
    const want = TOP.map((p) => DEFAULT_SCHEME[FACE_OF[c.state[p]]]);
    expect(topState(c.moves), JSON.stringify(c.moves)).toEqual(want);
  }
});

test('空の手順は、megaminx-image の揃った状態と同じ 26 色', () => {
  expect(topState('')).toEqual(stickerColors());
  expect(topState('  \n ')).toEqual(stickerColors());
});

test('26 個の色を返し、megaminx-image の state にそのまま渡せる', () => {
  const s = scrambleCases.find((c) => c.style === 'roudai')!.scramble;
  const top = topState(s);
  expect(top).toHaveLength(26);
  expect(stickerColors({ state: top })).toEqual(top);
  expect(svg({ state: top }).startsWith('<svg')).toBe(true);
});

test('R と D だけの手順では、U と L の間の 3 個のピースの 8 枚は揃った状態の色のまま', () => {
  const still = TOP.flatMap((p, j) => (PERM.R[p] === p && PERM.D[p] === p ? [j] : []));
  expect(still).toHaveLength(8);
  const solved = topState('');
  const top = topState('R++ D-- R+ D++ R-- D- R++ D++ R- D--');
  for (const j of still) expect(top[j]).toBe(solved[j]);
  expect(top).not.toEqual(solved);
});

test('R++ のあとの上面のセンター（0 番）は、元の U の色ではない（持ち替えて直さない）', () => {
  expect(topState('R++')[0]).not.toBe(DEFAULT_SCHEME.U);
});

const FULL = { ...DEFAULT_SCHEME };

test('12 面すべての配色なら、その色で返す。16 進は小文字にそろえる', () => {
  const scheme = { ...FULL, U: '#FF00AA', F: 'r' } as const;
  const top = topState('', { scheme });
  expect(top[0]).toBe('#ff00aa');
  expect(top[6]).toBe('#ff00aa'); // U の面の辺 2
  expect(top[18]).toBe('r'); //       辺 2（F）の面の上の列の辺
});

test('既定の配色と混ぜない：12 面のうち 1 面でも無ければ TypeError', () => {
  const { DR: _dr, ...withoutDR } = FULL;
  expect(() => topState('', { scheme: withoutDR })).toThrow(new TypeError('No color set for face: DR'));
});

test('配色の不備は TypeError', () => {
  expect(() => topState('', { scheme: { ...FULL, FR: 'r' } as never })).toThrow(new TypeError('Unknown face: "FR"'));
  expect(() => topState('', { scheme: { ...FULL, U: 'orange' } as never })).toThrow(new TypeError('Unknown color: "orange"'));
  expect(() => topState('', { scheme: { ...FULL, U: '#12345' } as never })).toThrow(new TypeError('Unknown color: "#12345"'));
  expect(() => topState('', { scheme: 'u' as never })).toThrow(new TypeError('"scheme" must be an object (got "u")'));
  expect(() => topState('', { scheme: null as never })).toThrow(new TypeError('"scheme" must be an object (got null)'));
  expect(() => topState('', { scheme: [] as never })).toThrow(new TypeError('"scheme" must be an object (got [])'));
});

test('すべての色のコードと #rrggbb を受け付ける', () => {
  for (const code of Object.keys(COLOR_CODES)) {
    expect(topState('', { scheme: { ...FULL, U: code } as never })[0]).toBe(code);
  }
  expect(topState('', { scheme: { ...FULL, U: '#abcdef' } })[0]).toBe('#abcdef');
});

test('{ scheme: undefined } は既定の配色', () => {
  expect(topState('', { scheme: undefined })).toEqual(topState(''));
});

test('手順が文字列でない・設定がオブジェクトでない・知らない設定の名前は TypeError', () => {
  expect(() => topState(3 as never)).toThrow(new TypeError('Moves must be a string (got 3)'));
  expect(() => topState(undefined as never)).toThrow(new TypeError('Moves must be a string (got undefined)'));
  expect(() => topState('', 5 as never)).toThrow(new TypeError('Options must be an object (got 5)'));
  expect(() => topState('', { schemes: {} } as never)).toThrow(new TypeError('Unknown option: "schemes"'));
});

test('読めない手は SyntaxError（位置つき）', () => {
  expect(() => topState('R++ R2')).toThrow(new SyntaxError('Invalid move: "R2" (at position 4)'));
});
