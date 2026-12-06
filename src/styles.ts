// スクランブルの形式（data-model.md の「形式」。サイトの js/wca-scramble.js の STYLES と同じ値）。公開しない。
//   lines：行の数、moves：1 行の R・D の手の数（このあと U / U'）、quarter：1/5 回転にする手の位置（0 から）
//   new66 はサイトの前の新方式。作らないが、読むときに見分けてエラーにするために持つ

export interface StyleDef {
  readonly lines: number;
  readonly moves: number;
  readonly quarter: readonly number[];
}

export const STYLES: Readonly<Record<'wca' | 'roudai' | 'new66', StyleDef>> = Object.freeze({
  wca: Object.freeze({ lines: 7, moves: 10, quarter: Object.freeze([]) }),
  roudai: Object.freeze({ lines: 8, moves: 8, quarter: Object.freeze([2, 3]) }),
  new66: Object.freeze({ lines: 6, moves: 10, quarter: Object.freeze([0, 1, 4, 5]) }),
});
