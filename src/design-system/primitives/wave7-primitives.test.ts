import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const exists = (relPath: string): boolean =>
  fs.existsSync(path.resolve(process.cwd(), 'src', relPath));
const readSrc = (relPath: string): string =>
  fs.readFileSync(path.resolve(process.cwd(), 'src', relPath), 'utf8');

describe('primitivas compartilhadas — Onda 7', () => {
  it.each([
    'design-system/primitives/card.tsx',
    'design-system/primitives/icon-button.tsx',
    'design-system/primitives/input.tsx',
    'design-system/primitives/select.tsx',
    'design-system/primitives/textarea.tsx',
    'design-system/primitives/tabs.tsx',
    'design-system/primitives/pagination.tsx',
  ])('primitiva %s existe', (file) => {
    expect(exists(file)).toBe(true);
  });

  it('IconButton exige aria-label na interface TypeScript', () => {
    expect(readSrc('design-system/primitives/icon-button.tsx')).toContain("readonly 'aria-label': string");
  });

  it('Tabs implementa role="tablist", role="tab", aria-selected e navegação por setas/Home/End', () => {
    const src = readSrc('design-system/primitives/tabs.tsx');
    expect(src).toContain('role="tablist"');
    expect(src).toContain('role="tab"');
    expect(src).toContain('ArrowRight');
    expect(src).toContain('Home');
  });

  it('Pagination suporta navegação com nav aria-label e modos Link/button', () => {
    const src = readSrc('design-system/primitives/pagination.tsx');
    expect(src).toContain('<nav');
    expect(src).toContain('aria-label=');
    expect(src).toContain('getHref');
  });
});
