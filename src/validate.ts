// 設定の検証（contracts/api.md）。公開しない。

/** 値を短く書く（エラーのメッセージ用） */
export function show(value: unknown): string {
  if (typeof value === 'function') return 'a function';
  if (typeof value === 'bigint') return `${value}n`;
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value); // NaN・Infinity（JSON では null になる）
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/**
 * 設定を確かめる。undefined は {}。オブジェクトでない・知らない名前は TypeError。
 * 値が undefined の項目は、指定しないのと同じなので除いて返す。
 */
export function checkOptions(options: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (options === undefined) return {};
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`Options must be an object (got ${show(options)})`);
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(options)) {
    if (!allowed.includes(key)) throw new TypeError(`Unknown option: ${JSON.stringify(key)}`);
    if (value !== undefined) out[key] = value;
  }
  return out;
}
