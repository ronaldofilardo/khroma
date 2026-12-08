import { describe, expect, it } from 'vitest';
import {
  groupPendingDistributorRequests,
  isDirectIntegratorRequest,
} from './distributor-dispatch-rules';

describe('distributor-dispatch-rules', () => {
  it('agrupa pedidos pendentes por distribuidor e puxa seriais EM_ESTOQUE sem conflito', () => {
    const requests = [
      {
        id: 'req-1', status: 'PENDENTE', quantity: 2, isKit: false,
        product: { id: 'prod-cam' },
        requesterOrg: { id: 'dist-x', name: 'Gestor X', isDistributor: true },
        _count: { fulfillments: 1 },
      },
      {
        id: 'req-2', status: 'PENDENTE', quantity: 1, isKit: false,
        product: { id: 'prod-cam' },
        requesterOrg: { id: 'dist-x', name: 'Gestor X', isDistributor: true },
        _count: { fulfillments: 0 },
      },
      {
        id: 'req-direct', status: 'PENDENTE', quantity: 1, isKit: false,
        product: { id: 'prod-cam' },
        requesterOrg: { id: 'int-1', name: 'Integrador Direto', isDistributor: false },
      },
      {
        id: 'req-kit', status: 'PENDENTE', quantity: 1, isKit: true,
        product: { id: 'prod-cam' },
        requesterOrg: { id: 'dist-x', name: 'Gestor X', isDistributor: true },
      },
    ];
    const inventory = [
      { id: 'inv-1', serialNumber: 'SN-01', status: 'EM_ESTOQUE', parentInventoryId: null, product: { id: 'prod-cam' } },
      { id: 'inv-2', serialNumber: 'SN-02', status: 'EM_ESTOQUE', parentInventoryId: null, product: { id: 'prod-cam' } },
      { id: 'inv-child', serialNumber: 'SN-CHILD', status: 'EM_ESTOQUE', parentInventoryId: 'inv-parent', product: { id: 'prod-cam' } },
      { id: 'inv-transit', serialNumber: 'SN-03', status: 'EM_TRANSITO_GESTOR', parentInventoryId: null, product: { id: 'prod-cam' } },
    ];

    const groups = groupPendingDistributorRequests(requests, inventory);

    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ distributorId: 'dist-x', totalUnits: 2 });
    expect(groups[0]?.orders[0]).toMatchObject({ remaining: 1, suggestedSerials: ['SN-01'] });
    expect(groups[0]?.orders[1]).toMatchObject({ remaining: 1, suggestedSerials: ['SN-02'] });
    expect(groups[0]?.orders[0]?.availableStock).toHaveLength(2);
    expect(isDirectIntegratorRequest(requests[2]!)).toBe(true);
    expect(isDirectIntegratorRequest(requests[0]!)).toBe(false);
  });
});
