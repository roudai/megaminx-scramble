// ブラウザ 3 種で、Node.js と同じ結果になるか（research.md の R9・原則 III）。
// npm run test:browser（ビルドしてから、リポジトリのルートをテスト用のサーバーで配って読む）。
// dist/index.js は 'megaminx-image'（裸の名前）を読むので、importmap で node_modules のファイルに向ける。
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { DEFAULT_SCHEME } from 'megaminx-image';
import { FACE_OF, TOP } from '../../src/moves-table.js';

const golden = (name: string) => JSON.parse(readFileSync(new URL(`../golden/${name}`, import.meta.url), 'utf8')).cases;
const scrambles: { style: string; random: number[]; scramble: string }[] = golden('scrambles.json');
const states: { moves: string; state: number[] }[] = golden('states.json');
const pick = <T>(list: T[], n: number) => list.filter((_, i) => i % Math.ceil(list.length / n) === 0).slice(0, n);

test.beforeEach(async ({ page }) => {
  await page.goto('/test/browser/blank.html');
  await page.evaluate(() => {
    const map = document.createElement('script');
    map.type = 'importmap';
    map.textContent = JSON.stringify({ imports: { 'megaminx-image': '/node_modules/megaminx-image/dist/index.js' } });
    document.head.append(map);
  });
});

test('同じ乱数の列から、サイトと同じスクランブル', async ({ page }) => {
  const cases = [...pick(scrambles.filter((c) => c.style === 'wca'), 10), ...pick(scrambles.filter((c) => c.style === 'roudai'), 10)];
  const actual = await page.evaluate(async (cases) => {
    const m = await import('/dist/index.js' as string);
    return cases.map((c) => {
      let i = 0;
      return m.scramble({ style: c.style, random: () => c.random[i++] });
    });
  }, cases);
  expect(actual).toEqual(cases.map((c) => c.scramble));
});

test('手順から、サイトと同じ上面の 26 色', async ({ page }) => {
  const cases = pick(states, 10);
  const actual = await page.evaluate(async (moves) => {
    const m = await import('/dist/index.js' as string);
    return moves.map((s) => m.topState(s));
  }, cases.map((c) => c.moves));
  expect(actual).toEqual(cases.map((c) => TOP.map((p) => DEFAULT_SCHEME[FACE_OF[c.state[p]]])));
});

test('random を渡さないと、ブラウザの crypto で作る。上面を megaminx-image で画像にできる', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const m = await import('/dist/index.js' as string);
    const image = await import('megaminx-image' as string);
    const s = m.scramble();
    return { lines: s.split('\n').length, style: m.scrambleStyle(s), svg: image.svg({ state: m.topState(s) }) };
  });
  expect(result.lines).toBe(7);
  expect(result.style).toBe('wca');
  expect(result.svg.startsWith('<svg')).toBe(true);
});
