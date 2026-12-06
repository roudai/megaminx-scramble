// スクランブルを作る（contracts/api.md・contracts/notation.md）。
// サイトの js/wca-scramble.js の megaminx()・lineText() を書き写したもの（research.md の R1）。
// 乱数は、行の順に、各行の R・D の手の順に 1 回ずつ呼び、0.5 未満なら時計回り（+）。行の最後の U / U' のためには呼ばない。
import { checkRandomValue, defaultRandom } from './random.js';
import { STYLES, type StyleDef } from './styles.js';
import { checkOptions, show } from './validate.js';

/** スクランブルの形式 */
export type ScrambleStyle = 'wca' | 'roudai';

/** scramble の設定 */
export interface ScrambleOptions {
  /** 形式。既定は 'wca' */
  style?: ScrambleStyle;
  /** 0 以上 1 未満を返す関数。既定は crypto.getRandomValues */
  random?: () => number;
}

const OPTIONS = ['style', 'random'] as const;

/** 1 行の文字列。ccw は R・D の手ごとの向き（true = 反時計回り）。最後の U / U' は最後の D の向きに合わせる */
function lineText(st: StyleDef, ccw: readonly boolean[]): string {
  const moves: string[] = [];
  for (let i = 0; i < st.moves; i++) {
    const amount = st.quarter.includes(i) ? 1 : 2;
    moves.push((i % 2 === 0 ? 'R' : 'D') + (ccw[i] ? '-' : '+').repeat(amount));
  }
  moves.push(ccw[st.moves - 1] ? "U'" : 'U');
  return moves.join(' ');
}

/** メガミンクスのスクランブル（WCA 公式か Roudai 式）。行は '\n' で区切る */
export function scramble(options?: ScrambleOptions): string {
  const opts = checkOptions(options, OPTIONS);
  // 値が undefined の設定は checkOptions が除くので、ここで無ければ「指定しない」。null は値として確かめる
  const style = 'style' in opts ? opts.style : 'wca';
  if (style !== 'wca' && style !== 'roudai') {
    throw new TypeError(`Unknown style: ${show(style)} (expected "wca" or "roudai")`);
  }
  const random = 'random' in opts ? opts.random : defaultRandom;
  if (typeof random !== 'function') throw new TypeError(`"random" must be a function (got ${show(random)})`);
  const st = STYLES[style];
  const lines: string[] = [];
  for (let l = 0; l < st.lines; l++) {
    const ccw: boolean[] = [];
    for (let i = 0; i < st.moves; i++) ccw.push(!(checkRandomValue(random()) < 0.5));
    lines.push(lineText(st, ccw));
  }
  return lines.join('\n');
}
