import { describe, expect, it } from 'vitest';
import { buildDrafts } from './distribution-draft-service';

describe('buildDrafts', () => {
  it('reporta falha quando produto não existe no catálogo', () => {
    const seeds = new Map([
      ['p-missing', { productId: 'p-missing', code: '', name: '', rules: [], contributions: [] }],
    ]);
    const res = buildDrafts({
      period: '2026-12',
      seeds: seeds as never,
      products: [],
      participations: [],
      companyLinks: [],
    });
    expect(res.drafts).toEqual([]);
    expect(res.failures[0]).toContain('p-missing');
  });

  it('reporta falha quando regras de participação não permitem calcular distribuição', () => {
    const seeds = new Map([
      ['p-1', { productId: 'p-1', code: '', name: '', rules: [], contributions: [{ baseAmount: 100, count: 1 }] }],
    ]);
    const res = buildDrafts({
      period: '2026-12',
      seeds: seeds as never,
      products: [{ id: 'p-1', code: 'CAM-1', name: 'Camera' }] as never,
      participations: [],
      companyLinks: [],
    });
    expect(res.drafts).toEqual([]);
    expect(res.failures[0]).toContain('CAM-1');
  });

  it('monta rascunho quando participações válidas somam 100% da base', () => {
    const seeds = new Map([
      ['p-1', { productId: 'p-1', code: '', name: '', rules: [], contributions: [{ chargeId: 'c-1', baseAmount: 100, amount: 100, isFixed: false }] }],
    ]);
    const res = buildDrafts({
      period: '2026-12',
      seeds: seeds as never,
      products: [{ id: 'p-1', code: 'CAM-1', name: 'Camera' }] as never,
      participations: [
        {
          id: 'part-1', productId: 'p-1', actor: 'KHROMA', role: 'Plataforma',
          sharePercent: 100, shareAmount: 0, status: 'APROVADA',
          validFrom: new Date('2025-01-01T00:00:00.000Z'), validTo: null,
        },
      ] as never,
      companyLinks: [],
    });
    expect(res.failures).toEqual([]);
    expect(res.drafts).toHaveLength(1);
  });
});
