import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryDistributorConsolidatedTx } from './distributor-consolidated-repository';

describe('queryDistributorConsolidatedTx', () => {
  it('consolida estoque do distribuidor, demanda, pedidos ao suporte e servicos da carteira', async () => {
    const mockTx = {
      product: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ id: 'hw-1', code: 'TOT01', name: 'Totem', isHardware: true }])
          .mockResolvedValueOnce([{ id: 'srv-1', code: 'KMC-0101', name: 'Licença CRM' }]),
      },
      organization: {
        findMany: vi.fn().mockResolvedValueOnce([{ id: 'org-int-1' }]),
      },
      equipmentInventory: {
        groupBy: vi.fn()
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 4 } }])
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 2 } }]),
      },
      equipmentRequest: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ productId: 'hw-1', quantity: 10, _count: { fulfillments: 1 } }])
          .mockResolvedValueOnce([{ productId: 'hw-1', quantity: 1, _count: { fulfillments: 0 } }]),
      },
      contractItem: {
        groupBy: vi.fn().mockResolvedValueOnce([
          { productId: 'srv-1', activationStatus: 'ATIVO', _count: { _all: 5 } },
        ]),
      },
    } as unknown as TenantTransaction;

    const result = await queryDistributorConsolidatedTx(mockTx, 'org-gestor-1');

    expect(result.equipments[0]).toEqual({
      productId: 'hw-1',
      productCode: 'TOT01',
      productName: 'Totem',
      currentStockQuantity: 4,
      inTransitQuantity: 2,
      integratorDemandQuantity: 9,
      requestedToSuporteQuantity: 1,
      shortageQuantity: 2,
    });
    expect(result.totals).toEqual({
      currentStockTotal: 4,
      inTransitTotal: 2,
      integratorDemandTotal: 9,
      requestedToSuporteTotal: 1,
      shortageTotal: 2,
      activeServicesTotal: 5,
    });
  });
});
