import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryDemandConsolidationTx } from './demand-consolidation-repository';

describe('queryDemandConsolidationTx', () => {
  it('consolida demanda central, origem, previsão, estoque livre/reservado e PO em trânsito', async () => {
    const mockTx = {
      product: {
        findMany: vi.fn().mockResolvedValueOnce([
          { id: 'p-1', code: 'CAM', name: 'Câmera', companyLinks: [{ company: { id: 'sup-1', name: 'Fornecedor A' } }] },
        ]),
      },
      equipmentRequest: {
        findMany: vi.fn()
          .mockResolvedValueOnce([
            {
              id: 'r-1', requestCode: 'REQ-1', productId: 'p-1', quantity: 3, createdAt: new Date('2026-12-01'),
              requesterOrg: { name: 'Dist Sul', isDistributor: true, manager: null },
              consumerAccount: null, _count: { fulfillments: 1 }, demandAllocations: [{ status: 'PREVISTA' }],
              originRequest: { requestCode: 'ORIG-1', requesterOrg: { name: 'Int Alfa', manager: { name: 'Mgr Sul' } }, consumerAccount: { name: 'Cli 1' } },
            },
            {
              id: 'r-2', requestCode: 'REQ-2', productId: 'p-1', quantity: 2, createdAt: new Date('2026-12-02'),
              requesterOrg: { name: 'Int Beta', isDistributor: false, manager: { name: 'Mgr Norte' } },
              consumerAccount: { name: 'Cli 2' }, _count: { fulfillments: 0 }, demandAllocations: [{ status: 'RESERVADA' }],
              originRequest: null,
            },
            {
              id: 'r-3', requestCode: 'REQ-3', productId: 'p-1', quantity: 1, createdAt: new Date('2026-12-03'),
              requesterOrg: { name: 'Int Gama', isDistributor: false, manager: null },
              consumerAccount: null, _count: { fulfillments: 1 }, demandAllocations: [], originRequest: null,
            },
          ])
          .mockResolvedValueOnce([
            { productId: 'p-1', quantity: 4, _count: { fulfillments: 1 } },
            { productId: 'p-1', quantity: 1, _count: { fulfillments: 1 } },
          ]),
      },
      equipmentInventory: {
        groupBy: vi.fn()
          .mockResolvedValueOnce([{ productId: 'p-1', _count: { _all: 2 } }])
          .mockResolvedValueOnce([{ productId: 'p-1', _count: { _all: 1 } }]),
      },
      purchaseOrderLine: {
        findMany: vi.fn().mockResolvedValueOnce([
          { productId: 'p-1', quantity: 5, receivedQuantity: 2 },
          { productId: 'p-1', quantity: 2, receivedQuantity: 2 },
        ]),
      },
    } as unknown as TenantTransaction;

    const rows = await queryDemandConsolidationTx(mockTx);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.traces).toHaveLength(2);
    expect(rows[0]?.demandQuantity).toBe(4);
    expect(rows[0]?.incomingQuantity).toBe(3);
  });
});
