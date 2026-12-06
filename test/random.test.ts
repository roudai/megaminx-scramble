// 乱数（research.md の R5）
import { afterEach, expect, test, vi } from 'vitest';
import { checkRandomValue, defaultRandom } from '../src/random.js';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('既定の乱数は 0 以上 1 未満', () => {
  for (let i = 0; i < 1000; i++) {
    const v = defaultRandom();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  }
});

test('既定の乱数は crypto.getRandomValues の 32 ビットの整数を 2^32 で割った値', () => {
  vi.stubGlobal('crypto', {
    getRandomValues: (a: Uint32Array) => {
      a[0] = 0x80000000;
      return a;
    },
  });
  expect(defaultRandom()).toBe(0.5);
});

test('crypto が無ければ Error（Math.random に切り替えない）', () => {
  vi.stubGlobal('crypto', undefined);
  expect(() => defaultRandom()).toThrow(new Error('crypto.getRandomValues is not available; pass a "random" function'));
});

test('crypto.getRandomValues が関数でなければ Error', () => {
  vi.stubGlobal('crypto', {});
  expect(() => defaultRandom()).toThrow(/crypto\.getRandomValues is not available/);
});

test.each([0, 0.4999, 0.5, 0.999, 1 - Number.EPSILON / 2])('0 以上 1 未満の数（%s）はそのまま返る', (v) => {
  expect(checkRandomValue(v)).toBe(v);
});

test.each([
  [1, '1'],
  [-0.1, '-0.1'],
  [NaN, 'NaN'],
  [Infinity, 'Infinity'],
  [-Infinity, '-Infinity'],
])('0 以上 1 未満でない数（%s）は RangeError', (v, shown) => {
  expect(() => checkRandomValue(v)).toThrow(new RangeError(`random() must return a number in [0, 1) (got ${shown})`));
});

test.each([
  ['a', '"a"'],
  [undefined, 'undefined'],
  [null, 'null'],
  [0n, '0n'],
])('数でない値（%s）は TypeError', (v, shown) => {
  expect(() => checkRandomValue(v)).toThrow(new TypeError(`random() must return a number (got ${shown})`));
});
