import { describe, expect, it, vi } from 'vitest';

vi.mock('./faturamento-charge-mapper', () => ({
  resolvePriorPaidCharges: () => 1,
  toChargeItemDto: ({ charge, sequence }: { charge: { id: string }; sequence: number }) => ({
    id: charge.id,
    sequence,
  }),
}));

import { assembleHierarchy, toPaidCountMap } from './faturamento-hierarchy-builder';

describe('faturamento-hierarchy-builder', () => {
  it('converte linhas de contagem paga com fallback para entrada não array', () => {
    expect(toPaidCountMap(undefined as never).size).toBe(0);
    const map = toPaidCountMap([{ consumerAccountId: 'acc-1', _count: { _all: 3 } }]);
    expect(map.get('acc-1')).toBe(3);
  });

  it('agrupa cobranças sob gestor -> integrador -> consumidor e ignora org desconhecida', () => {
    const tree = assembleHierarchy(
      [
        { id: 'int-1', name: 'Int 1', manager: { id: 'mgr-1', name: 'Gestor SP' } },
        { id: 'int-2', name: 'Int 2', manager: null },
      ] as never,
      [
        { id: 'c-1', organizationId: 'int-1', consumerAccountId: 'acc-1', consumerAccount: { name: 'Cliente A' } },
        { id: 'c-2', organizationId: 'int-1', consumerAccountId: 'acc-1', consumerAccount: { name: 'Cliente A' } },
        { id: 'c-3', organizationId: 'org-missing', consumerAccountId: 'acc-2', consumerAccount: { name: 'Cliente B' } },
        { id: 'c-4', organizationId: 'int-2', consumerAccountId: 'acc-3', consumerAccount: { name: 'Cliente C' } },
      ] as never,
      true,
      new Map([['acc-1', 1]]),
    );

    expect(tree).toHaveLength(2);
    expect(tree[0]?.integrators[0]?.consumers[0]?.charges).toHaveLength(2);
    expect(tree[1]).toMatchObject({ gestorId: 'sem-gestor', gestorName: 'Khroma Direto' });
  });
});
