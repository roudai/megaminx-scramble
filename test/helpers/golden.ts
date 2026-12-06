// サイトから書き出した正解データ（test/golden/。scripts/export-from-site.mjs が作る。手で直さない）
import { readFileSync } from 'node:fs';

export interface Site {
  repo: string;
  commit: string;
}

export interface ScrambleCase {
  style: 'wca' | 'roudai';
  random: number[];
  scramble: string;
}

export interface StateCase {
  moves: string;
  state: number[];
}

export interface ParseCase {
  text: string;
  /** サイトの styleOf の答えのまま */
  style: 'wca' | 'new' | 'new66' | null;
}

export type FaceMoves = Record<string, number[]>;

const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(`../golden/${name}`, import.meta.url), 'utf8')) as T;

export const scrambleCases = read<{ site: Site; cases: ScrambleCase[] }>('scrambles.json').cases;
export const stateCases = read<{ site: Site; cases: StateCase[] }>('states.json').cases;
export const parseCases = read<{ site: Site; cases: ParseCase[] }>('parse.json').cases;
export const faceMoves = read<{ site: Site; perm: FaceMoves }>('face-moves.json').perm;
