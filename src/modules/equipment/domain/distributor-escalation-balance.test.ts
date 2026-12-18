import { describe, expect, it } from 'vitest';
import { calculateOpenEscalatedQty } from './distributor-escalation-balance';
import { calculateMissingEscalations } from './distributor-shortage-rules';

describe('distributor-escalation-balance', () => {
  it('retorna zero quando não há escalonamentos', () => {
    expect(calculateOpenEscalatedQty(undefined)).toBe(0);
    expect(calculateOpenEscalatedQty([])).toBe(0);
  });

  it('soma apenas saldo pendente de escalonamentos com status PENDENTE', () => {
    const qty = calculateOpenEscalatedQty([
      { id: 'esc-1', status: 'PENDENTE', quantity: 5, _count: { fulfillments: 2 } },
      { id: 'esc-2', status: 'PENDENTE', quantity: 2, _count: { fulfillments: 0 } },
      { id: 'esc-3', status: 'ATENDIDO', quantity: 4, _count: { fulfillments: 4 } },
      { id: 'esc-4', status: 'CANCELADO', quantity: 3, _count: { fulfillments: 0 } },
    ]);

    expect(qty).toBe(5);
  });

  it('desconta saldo já escalado ao calcular faltas locais após recebimento parcial', () => {
    const requests = [
      {
        id: 'req-1',
        status: 'PENDENTE',
        quantity: 5,
        isKit: false,
        createdAt: '2026-12-17T10:00:00Z',
        product: { id: 'prod-cam', code: 'KME-0205', name: 'Camera IP' },
        escalatedRequests: [{ id: 'esc-1', status: 'PENDENTE', quantity: 5, _count: { fulfillments: 2 } }],
      },
    ];
    const readyStock = [
      { status: 'ESTOQUE_GESTOR', parentInventoryId: null, product: { id: 'prod-cam', code: 'KME-0205' } },
      { status: 'ESTOQUE_GESTOR', parentInventoryId: null, product: { id: 'prod-cam', code: 'KME-0205' } },
    ];

    const summary = calculateMissingEscalations(requests, readyStock);

    expect(summary.totalMissingUnits).toBe(0);
    expect(summary.missingOrders).toHaveLength(0);
  });
});
