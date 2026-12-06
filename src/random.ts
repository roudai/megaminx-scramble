// 乱数（research.md の R5）。公開しない。
import { show } from './validate.js';

/**
 * 既定の乱数：crypto.getRandomValues で得た符号なし 32 ビットの整数を 2^32 で割った値（サイトと同じ）。
 * crypto が無い環境では、Math.random に切り替えず Error にする（原則 II）。読み込んだときではなく、呼んだときに確かめる。
 */
export function defaultRandom(): number {
  const c = (globalThis as { crypto?: { getRandomValues?: unknown } }).crypto;
  if (!c || typeof c.getRandomValues !== 'function') {
    throw new Error('crypto.getRandomValues is not available; pass a "random" function');
  }
  const buf = new Uint32Array(1);
  (c as Crypto).getRandomValues(buf);
  return buf[0] / 4294967296;
}

/** 乱数の関数が返した値を確かめる。0 以上 1 未満の数ならそのまま返す */
export function checkRandomValue(value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`random() must return a number (got ${show(value)})`);
  if (!(value >= 0 && value < 1)) throw new RangeError(`random() must return a number in [0, 1) (got ${show(value)})`);
  return value;
}
