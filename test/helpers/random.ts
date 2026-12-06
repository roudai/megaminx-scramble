// テスト用の乱数の関数

/** 配列の数を順に返し、呼ばれた回数を数える。使い切ったら投げる */
export function sequence(values: readonly number[]): (() => number) & { readonly calls: number } {
  let calls = 0;
  const fn = () => {
    if (calls >= values.length) throw new Error(`random() called more than ${values.length} times`);
    return values[calls++];
  };
  Object.defineProperty(fn, 'calls', { get: () => calls });
  return fn as (() => number) & { readonly calls: number };
}

/** 決まった種の擬似乱数（mulberry32）。0 以上 1 未満 */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
