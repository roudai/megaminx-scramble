// スクランブルの文字列を読む（spec の User Story 2・FR-007〜010、contracts/notation.md の「読むとき」）
import { expect, test } from 'vitest';
import { scrambleStyle } from '../src/index.js';
import { parseCases, scrambleCases } from './helpers/golden.js';

test('正解データ（サイトの styleOf の答え）と同じ形式か、決まったエラー', () => {
  expect(parseCases.length).toBeGreaterThanOrEqual(30);
  for (const c of parseCases) {
    if (c.style === 'wca') expect(scrambleStyle(c.text), JSON.stringify(c.text)).toBe('wca');
    else if (c.style === 'new') expect(scrambleStyle(c.text), JSON.stringify(c.text)).toBe('roudai');
    else if (c.style === 'new66') {
      expect(() => scrambleStyle(c.text)).toThrow(new SyntaxError('The old 6-line Roudai style is not supported'));
    } else expect(() => scrambleStyle(c.text), JSON.stringify(c.text)).toThrow(SyntaxError);
  }
});

const wca = scrambleCases.find((c) => c.style === 'wca')!.scramble;
const roudai = scrambleCases.find((c) => c.style === 'roudai')!.scramble;
const wcaLines = wca.split('\n');

test('サイトで作った両方の形式を読める', () => {
  expect(scrambleStyle(wca)).toBe('wca');
  expect(scrambleStyle(roudai)).toBe('roudai');
});

test('前後の空白と空行・行末の空白・手の間の空白やタブ・全角の空白・CRLF は無視する', () => {
  expect(scrambleStyle(`\n \t\n${wca}\n\n  `)).toBe('wca');
  expect(scrambleStyle(wcaLines.map((l) => `  ${l}\t `).join('\n'))).toBe('wca');
  expect(scrambleStyle(wca.replace(/ /g, ' \t　 '))).toBe('wca');
  expect(scrambleStyle(roudai.replace(/\n/g, '\r\n'))).toBe('roudai');
});

test.each(['', '   ', '\n\n', ' \r\n\t '])('空・空白だけ（%j）は Scramble is empty', (text) => {
  expect(() => scrambleStyle(text)).toThrow(new SyntaxError('Scramble is empty'));
});

test('行の数が合わない', () => {
  expect(() => scrambleStyle(wcaLines.slice(0, 5).join('\n'))).toThrow(
    new SyntaxError('Expected 7 lines (wca) or 8 lines (roudai), got 5'),
  );
  expect(() => scrambleStyle([...wcaLines, ...wcaLines].join('\n'))).toThrow(
    new SyntaxError('Expected 7 lines (wca) or 8 lines (roudai), got 14'),
  );
});

test('形式に合わない最初の行を、行の番号と文字列で示す', () => {
  // 3 行目と 6 行目を壊しても、示すのは最初の 3 行目
  const broken = wcaLines.map((l, i) => (i === 2 || i === 5 ? l.replace('R', 'r') : l));
  expect(() => scrambleStyle(broken.join('\n'))).toThrow(
    new SyntaxError(`Line 3 is not a valid wca line: ${JSON.stringify(broken[2])}`),
  );
});

test('行の番号は元の文字列の行の番号（先頭の空行も数える）', () => {
  const broken = wcaLines.map((l, i) => (i === 2 ? l.replace(/ U'?$/, '') : l));
  expect(() => scrambleStyle('\n\n' + broken.join('\n'))).toThrow(
    new SyntaxError(`Line 5 is not a valid wca line: ${JSON.stringify(broken[2])}`),
  );
});

test('行の中の空白はそろえてから示す', () => {
  const broken = wcaLines.map((l, i) => (i === 0 ? '  ' + l.replace(/ /g, '  ').replace(/ U'?$/, '') : l));
  expect(() => scrambleStyle(broken.join('\n'))).toThrow(
    new SyntaxError(`Line 1 is not a valid wca line: ${JSON.stringify(wcaLines[0].replace(/ U'?$/, ''))}`),
  );
});

test('WCA 公式の途中に空行が 1 つあると 8 行になり、1 行目が Roudai 式の行に合わない', () => {
  const text = wca.replace('\n', '\n\n');
  expect(() => scrambleStyle(text)).toThrow(new SyntaxError(`Line 1 is not a valid roudai line: ${JSON.stringify(wcaLines[0])}`));
});

test('6 行でも new66 の形でなければ、行の数のエラー', () => {
  expect(() => scrambleStyle(wcaLines.slice(0, 6).join('\n'))).toThrow(
    new SyntaxError('Expected 7 lines (wca) or 8 lines (roudai), got 6'),
  );
});

test('途中の空行が最初に合わない行なら、空行を示す', () => {
  const text = [wcaLines[0], '', ...wcaLines.slice(1, 6)].join('\n'); // 6 行 + 空行 = 7 行
  expect(() => scrambleStyle(text)).toThrow(new SyntaxError('Line 2 is not a valid wca line: ""'));
});

test('行の最後の U / U\' が前の D と合わなくても、形式は判定される（サイトの古い記録を読むため）', () => {
  const flipped = wcaLines.map((l) => l.replace(/U'?$/, (u) => (u === 'U' ? "U'" : 'U'))).join('\n');
  expect(scrambleStyle(flipped)).toBe('wca');
});

test.each([[null, 'null'], [5, '5'], [[wca], JSON.stringify([wca])], [undefined, 'undefined']])(
  '文字列でない値（%j）は TypeError',
  (value, shown) => {
    expect(() => scrambleStyle(value as never)).toThrow(new TypeError(`Scramble must be a string (got ${shown})`));
  },
);
