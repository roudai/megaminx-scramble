// スクランブルの文字列を読む（contracts/notation.md の「読むとき」）。
// 判定の結果はサイトの js/wca-scramble.js の styleOf と同じ。エラーの行の番号を元の文字列の行で示すため、
// 「全体の前後の空白を除いてから \n で分ける」代わりに「\n で分けてから先頭と末尾の空白だけの行を除く」（同じ結果になる）。
import type { ScrambleStyle } from './scramble.js';
import { STYLES, type StyleDef } from './styles.js';
import { show } from './validate.js';

/** 形式の 1 行の正規表現（サイトの lineRe と同じ形） */
function lineRe(st: StyleDef): RegExp {
  const parts: string[] = [];
  for (let i = 0; i < st.moves; i++) {
    const a = st.quarter.includes(i) ? 1 : 2;
    parts.push((i % 2 === 0 ? 'R' : 'D') + '(' + '\\+'.repeat(a) + '|' + '-'.repeat(a) + ')');
  }
  return new RegExp('^' + parts.join(' ') + " (U'?)$");
}

const LINE_RE = { wca: lineRe(STYLES.wca), roudai: lineRe(STYLES.roudai), new66: lineRe(STYLES.new66) };
const BLANK = /^\s*$/;

/** スクランブルの文字列を読み、形式（'wca' か 'roudai'）を返す。合わなければ SyntaxError */
export function scrambleStyle(text: string): ScrambleStyle {
  if (typeof text !== 'string') throw new TypeError(`Scramble must be a string (got ${show(text)})`);
  const raw = text.split('\n');
  let start = 0;
  let end = raw.length;
  while (start < end && BLANK.test(raw[start])) start++;
  while (end > start && BLANK.test(raw[end - 1])) end--;
  if (start === end) throw new SyntaxError('Scramble is empty');
  const lines = raw.slice(start, end).map((l) => l.trim().replace(/\s+/g, ' '));

  if (lines.length === STYLES.new66.lines && lines.every((l) => LINE_RE.new66.test(l))) {
    throw new SyntaxError('The old 6-line Roudai style is not supported');
  }
  for (const style of ['wca', 'roudai'] as const) {
    if (lines.length !== STYLES[style].lines) continue;
    const bad = lines.findIndex((l) => !LINE_RE[style].test(l));
    if (bad < 0) return style;
    throw new SyntaxError(`Line ${start + bad + 1} is not a valid ${style} line: ${JSON.stringify(lines[bad])}`);
  }
  throw new SyntaxError(
    `Expected ${STYLES.wca.lines} lines (wca) or ${STYLES.roudai.lines} lines (roudai), got ${lines.length}`,
  );
}

// ---- Pochmann 記法の手順（contracts/notation.md の「上面の状態の手順」）----

/** 手：どの回し方（R・D・U）を、1/5 回転で何回（時計回りに数えて 1〜4） */
export interface Move {
  readonly axis: 'R' | 'D' | 'U';
  readonly turns: 1 | 2 | 3 | 4;
}

const MOVES: Readonly<Record<string, Move>> = {
  'R+': { axis: 'R', turns: 1 },
  'R++': { axis: 'R', turns: 2 },
  'R--': { axis: 'R', turns: 3 },
  'R-': { axis: 'R', turns: 4 },
  'D+': { axis: 'D', turns: 1 },
  'D++': { axis: 'D', turns: 2 },
  'D--': { axis: 'D', turns: 3 },
  'D-': { axis: 'D', turns: 4 },
  U: { axis: 'U', turns: 1 },
  "U'": { axis: 'U', turns: 4 },
};

/** 空白（\s）の並びで区切った手順を手の列にする。読めない手は SyntaxError（元の文字列の 0 から数えた位置つき） */
export function parseMoves(text: string): Move[] {
  const moves: Move[] = [];
  for (const m of text.matchAll(/\S+/g)) {
    const move = Object.prototype.hasOwnProperty.call(MOVES, m[0]) ? MOVES[m[0]] : undefined;
    if (!move) throw new SyntaxError(`Invalid move: ${JSON.stringify(m[0])} (at position ${m.index})`);
    moves.push(move);
  }
  return moves;
}
