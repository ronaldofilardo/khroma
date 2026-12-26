import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryConsolidatedOverviewTx } from './consolidated-overview-repository';

describe('queryConsolidatedOverviewTx', () => {
  it('calcula estoque atual, rascunho de PO e totais gerais de equipamentos e servicos', async () => {
    const mockTx = {
      product: {
        findMany: vi.fn()
          .mockResolvedValueOnce([
            {
              id: 'hw-1',
              code: 'TOT01',
              name: 'Totem',
              companyLinks: [{ company: { id: 'sup-1', name: 'Fornecedor A' } }],
            },
          ])
          .mockResolvedValueOnce([
            { id: 'srv-1', code: 'KMC-0101', name: 'Licença CRM' },
          ]),
      },
      equipmentRequest: {
        findMany: vi.fn()
          .mockResolvedValueOnce([
            {
              id: 'req-1',
              requestCode: 'PED-1',
              productId: 'hw-1',
              quantity: 10,
              createdAt: new Date('2026-12-01'),
              requesterOrg: { name: 'Dist Sul', isDistributor: true, manager: null },
              consumerAccount: null,
              _count: { fulfillments: 0 },
              demandAllocations: [],
              originRequest: null,
            },
          ])
          .mockResolvedValueOnce([]),
      },
      equipmentInventory: {
        groupBy: vi.fn()
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 3 } }])
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 2 } }]),
      },
      purchaseOrderLine: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ productId: 'hw-1', quantity: 4, receivedQuantity: 1 }])
          .mockResolvedValueOnce([{ productId: 'hw-1', quantity: 5 }]),
      },
      contractItem: {
        groupBy: vi.fn().mockResolvedValueOnce([
          { productId: 'srv-1', activationStatus: 'ATIVO', _count: { _all: 7 } },
        ]),
      },
    } as unknown as TenantTransaction;

    const overview = await queryConsolidatedOverviewTx(mockTx);

    expect(overview.equipments[0]).toMatchObject({
      productCode: 'TOT01',
      currentStockQuantity: 5,
      availableQuantity: 3,
      reservedQuantity: 2,
      demandQuantity: 10,
      incomingQuantity: 3,
      draftPoQuantity: 5,
      shortageQuantity: 2,
    });
    expect(overview.totals).toEqual({
      centralStockTotal: 5,
      centralStockFree: 3,
      centralStockReserved: 2,
      demandPendingTotal: 10,
      supplierSentTotal: 3,
      supplierDraftTotal: 5,
      shortageTotal: 2,
      activeServicesTotal: 7,
    });
  });
});
