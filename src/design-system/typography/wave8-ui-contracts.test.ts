import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findWave8Gaps } from './wave8-contracts.helpers';

const GAPS = findWave8Gaps(path.resolve(process.cwd(), 'src'));

describe('contratos de tipografia semântica — Onda 8', () => {
  it('substitui headings HTML crus por <Heading> fora de academy e global-error', () => {
    expect(GAPS.rawHeadings).toEqual([]);
  });

  it('substitui <label htmlFor=...> crus por <Label> do Design System', () => {
    expect(GAPS.rawHtmlForLabels).toEqual([]);
  });
});
