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
