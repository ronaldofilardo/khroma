import { describe, expect, it } from 'vitest';
import { calculateMissingEscalations } from './distributor-shortage-rules';

describe('distributor-shortage-rules', () => {
  it('consome estoque local em ordem FIFO e calcula falta com fallback de codigo', () => {
    const requests = [
      {
        id: 'req-newer', status: 'PENDENTE', quantity: 2, isKit: false,
        createdAt: '2026-12-08T12:00:00Z',
        product: { id: 'prod-chip', code: 'KME-0307', name: 'Chip 4G' },
      },
      {
        id: 'req-older', status: 'PENDENTE', quantity: 2, isKit: false,
        createdAt: '2026-12-08T10:00:00Z',
        product: { id: 'prod-chip', code: 'KME-0307', name: 'Chip 4G' },
        _count: { fulfillments: 1 },
      },
      {
        id: 'req-kit', status: 'PENDENTE', quantity: 1, isKit: true,
        createdAt: '2026-12-08T09:00:00Z',
        product: { id: 'prod-totem', code: 'KME-0202', name: 'Totem' },
      },
    ];
    const readyStock = [
      { status: 'ESTOQUE_GESTOR', parentInventoryId: null, product: { code: 'KME-0307' } },
    ];

    const summary = calculateMissingEscalations(requests, readyStock);

    expect(summary.byRequestId).toEqual({ 'req-newer': 2 });
    expect(summary.totalMissingUnits).toBe(2);
    expect(summary.missingOrders).toHaveLength(1);
    expect(summary.missingOrders[0]?.request.id).toBe('req-newer');
  });

  it('desconta cargas EM_TRANSITO_GESTOR para evitar pedido duplicado ao suporte', () => {
    const requests = [
      {
        id: 'req-1', status: 'PENDENTE', quantity: 3, isKit: false,
        createdAt: '2026-12-08T10:00:00Z',
        product: { id: 'prod-cam', code: 'KME-0205', name: 'Camera IP' },
      },
    ];
    const stock = [
      { status: 'EM_TRANSITO_GESTOR', parentInventoryId: null, product: { id: 'prod-cam', code: 'KME-0205' } },
      { status: 'EM_TRANSITO_GESTOR', parentInventoryId: null, product: { id: 'prod-cam', code: 'KME-0205' } },
    ];

    const summary = calculateMissingEscalations(requests, stock);

    expect(summary.byRequestId).toEqual({ 'req-1': 1 });
    expect(summary.totalMissingUnits).toBe(1);
  });
});
