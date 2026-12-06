// パッケージの形（原則 III・VI、FR-016）
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as api from '../src/index.js';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('実行時の依存は megaminx-image だけ', () => {
  expect(Object.keys(pkg.dependencies ?? {})).toEqual(['megaminx-image']);
  expect(pkg.peerDependencies).toBeUndefined();
  expect(pkg.optionalDependencies).toBeUndefined();
});

test('入口は "." と "./package.json" だけ', () => {
  expect(Object.keys(pkg.exports).sort()).toEqual(['.', './package.json']);
  expect(pkg.type).toBe('module');
  expect(pkg.engines.node).toBe('>=22.12');
});

test('公開する値は scramble・scrambleStyle・topState の 3 つだけ', () => {
  expect(Object.keys(api).sort()).toEqual(['scramble', 'scrambleStyle', 'topState']);
});
