// 設定の検証の共通部分（contracts/api.md）
import { expect, test } from 'vitest';
import { checkOptions } from '../src/validate.js';

const allowed = ['style', 'random'] as const;

test('undefined は空の設定', () => {
  expect(checkOptions(undefined, allowed)).toEqual({});
});

test('許した名前の設定はそのまま返る', () => {
  const random = () => 0;
  expect(checkOptions({ style: 'wca', random }, allowed)).toEqual({ style: 'wca', random });
});

test('値が undefined の設定は、指定しないのと同じ', () => {
  expect(checkOptions({ style: undefined, random: undefined }, allowed)).toEqual({});
  expect(Object.keys(checkOptions({ style: undefined }, allowed))).toEqual([]);
});

test.each([
  [5, '5'],
  ['wca', '"wca"'],
  [null, 'null'],
  [[], '[]'],
  [true, 'true'],
  [NaN, 'NaN'],
  [Infinity, 'Infinity'],
  [-Infinity, '-Infinity'],
  [() => 0, 'a function'],
])('オブジェクトでない設定（%s）は TypeError で、値がメッセージに出る', (value, shown) => {
  expect(() => checkOptions(value, allowed)).toThrow(new TypeError(`Options must be an object (got ${shown})`));
});

test('知らない名前は TypeError', () => {
  expect(() => checkOptions({ styles: 'wca' }, allowed)).toThrow(new TypeError('Unknown option: "styles"'));
});

test('値が undefined でも、知らない名前は TypeError（打ち間違いを黙って無視しない）', () => {
  expect(() => checkOptions({ algorithm: undefined }, allowed)).toThrow(new TypeError('Unknown option: "algorithm"'));
});
