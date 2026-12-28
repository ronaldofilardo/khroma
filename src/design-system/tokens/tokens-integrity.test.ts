import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findUndefinedCssVars,
  parseOklchTokens,
  splitThemeBlocks,
  wcagContrast,
} from './tokens-audit.helpers';

const SRC_ROOT = path.resolve(process.cwd(), 'src');
const TOKENS_PATH = path.join(SRC_ROOT, 'design-system/tokens/tokens.css');
const ACADEMY_PATH = path.join(SRC_ROOT, 'app/academy/academy.css');
const TOKENS_CSS = fs.readFileSync(TOKENS_PATH, 'utf8');
const { light: LIGHT_BLOCK, dark: DARK_BLOCK } = splitThemeBlocks(TOKENS_CSS);
const LIGHT = parseOklchTokens(LIGHT_BLOCK);
const DARK = { ...LIGHT, ...parseOklchTokens(DARK_BLOCK) };

describe('tokens.css — integridade e contraste WCAG AA (Onda 1)', () => {
  it('não deixa nenhuma variável CSS indefinida em arquivos .tsx/.css', { timeout: 20_000 }, () => {
    const missing = findUndefinedCssVars(SRC_ROOT, [TOKENS_PATH, ACADEMY_PATH]);
    expect(missing).toEqual([]);
  });

  it.each([
    ['--text-muted', '--surface-card', 4.5],
    ['--text-muted', '--surface-canvas', 4.5],
    ['--text-muted', '--surface-subtle', 4.5],
    ['--text-muted', '--surface-inset', 4.5],
    ['--accent-brand-contrast', '--accent-brand', 4.5],
    ['--accent-brand-contrast', '--accent-brand-hover', 4.5],
    ['--border-strong', '--surface-card', 3.0],
  ] as const)('light mode: %s sobre %s atinge >= %s:1', (fg, bg, min) => {
    expect(wcagContrast(LIGHT[fg]!, LIGHT[bg]!)).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ['--text-muted', '--surface-card', 4.5],
    ['--text-muted', '--surface-canvas', 4.5],
    ['--text-muted', '--surface-overlay', 4.5],
    ['--text-muted', '--surface-subtle', 4.5],
    ['--text-muted', '--surface-inset', 4.5],
    ['--accent-brand-contrast', '--accent-brand', 4.5],
    ['--accent-brand-contrast', '--accent-brand-hover', 4.5],
    ['--border-strong', '--surface-card', 3.0],
  ] as const)('dark mode: %s sobre %s atinge >= %s:1', (fg, bg, min) => {
    expect(wcagContrast(DARK[fg]!, DARK[bg]!)).toBeGreaterThanOrEqual(min);
  });

  it('todos os stops de --brand-gradient-purple atingem >= 4.5:1 com --accent-brand-contrast', () => {
    const gradientLine = LIGHT_BLOCK.match(/--brand-gradient-purple:\s*([^;]+);/)?.[1] ?? '';
    const stops = [...gradientLine.matchAll(/oklch\(\s*([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s*\)/g)].map(
      (match) => [Number(match[1]), Number(match[2]), Number(match[3])] as const,
    );
    expect(stops.length).toBeGreaterThanOrEqual(2);
    expect(stops.map((stop) => wcagContrast(LIGHT['--accent-brand-contrast']!, stop) >= 4.5)).not.toContain(false);
  });
});
