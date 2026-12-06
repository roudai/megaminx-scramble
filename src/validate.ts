// 設定の検証（contracts/api.md）。公開しない。
import { COLOR_CODES, DEFAULT_SCHEME, type Color, type Face } from 'megaminx-image';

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

// ---- 配色（research.md の R6）----
// 色のコードの表と 12 面の一覧は megaminx-image のものを使い、ここでは持たない（原則 III）

const FACES = Object.keys(DEFAULT_SCHEME) as Face[];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** 配色を確かめ、16 進を小文字にそろえる。12 面すべての色が要る（既定と混ぜない） */
export function normalizeScheme(scheme: unknown): Readonly<Record<Face, Color>> {
  if (typeof scheme !== 'object' || scheme === null || Array.isArray(scheme)) {
    throw new TypeError(`"scheme" must be an object (got ${show(scheme)})`);
  }
  const out = {} as Record<Face, Color>;
  for (const [face, color] of Object.entries(scheme)) {
    if (!(FACES as string[]).includes(face)) throw new TypeError(`Unknown face: ${JSON.stringify(face)}`);
    if (typeof color !== 'string' || !(Object.prototype.hasOwnProperty.call(COLOR_CODES, color) || HEX.test(color))) {
      throw new TypeError(`Unknown color: ${show(color)}`);
    }
    out[face as Face] = (color[0] === '#' ? color.toLowerCase() : color) as Color;
  }
  for (const face of FACES) {
    if (!(face in out)) throw new TypeError(`No color set for face: ${face}`);
  }
  return out;
}
