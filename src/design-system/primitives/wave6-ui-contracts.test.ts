import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findWave6Gaps } from './wave6-contracts.helpers';

const GAPS = findWave6Gaps(path.resolve(process.cwd(), 'src'));

describe('contratos de tipografia e pontuação — Onda 6', () => {
  it('elimina todas as micro-fontes arbitrárias abaixo de 12px (text-[8..11px])', () => {
    expect(GAPS.sub12Fonts).toEqual([]);
  });

  it('elimina setas coladas em labels de CTAs e links de navegação (Hallmark 63)', () => {
    expect(GAPS.gluedCtaArrows).toEqual([]);
  });
});
