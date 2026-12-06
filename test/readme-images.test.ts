// README の画像の例が、パッケージで作り直したものと同じか（原則 IX）
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { svg } from 'megaminx-image';
import { expect, test } from 'vitest';
// @ts-expect-error 型定義の無い開発用のスクリプト
import { readmeImages, readmeScrambles } from '../scripts/readme-images.mjs';
import { scramble, topState } from '../src/index.js';

const dir = new URL('../docs/images/', import.meta.url);
const images: Record<string, string> = readmeImages({ scramble, topState, svg });

test('docs/images/ のファイルがちょうど作り直したものだけ', () => {
  expect(existsSync(dir)).toBe(true);
  expect(readdirSync(dir).sort()).toEqual(Object.keys(images).sort());
});

test.each(Object.keys(images))('%s が作り直したものと同じ', (name) => {
  expect(readFileSync(new URL(name, dir), 'utf8')).toBe(images[name] + '\n');
});

test('README に、画像のもとにしたスクランブルがそのまま載っている', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const s: { wca: string; roudai: string } = readmeScrambles({ scramble });
  expect(readme).toContain(s.wca);
  expect(readme).toContain(s.roudai);
});
