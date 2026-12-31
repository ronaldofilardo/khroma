import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { queryIntegratorConsolidatedTx } from './integrator-consolidated-repository';

describe('queryIntegratorConsolidatedTx', () => {
  it('consolida unidades em maos, transito, solicitadas, instaladas e servicos do integrador', async () => {
    const mockTx = {
      product: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ id: 'hw-1', code: 'CAM01', name: 'Câmera', isHardware: true }])
          .mockResolvedValueOnce([{ id: 'srv-1', code: 'MON01', name: 'Monitoramento' }]),
      },
      equipmentInventory: {
        groupBy: vi.fn()
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 3 } }])
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 1 } }])
          .mockResolvedValueOnce([{ productId: 'hw-1', _count: { _all: 8 } }]),
      },
      equipmentRequest: {
        findMany: vi.fn().mockResolvedValueOnce([
          { productId: 'hw-1', quantity: 5, _count: { fulfillments: 2 } },
        ]),
      },
      contractItem: {
        groupBy: vi.fn().mockResolvedValueOnce([
          { productId: 'srv-1', activationStatus: 'ATIVO', _count: { _all: 6 } },
        ]),
      },
    } as unknown as TenantTransaction;

    const result = await queryIntegratorConsolidatedTx(mockTx, 'org-int-1');

    expect(result.equipments[0]).toEqual({
      productId: 'hw-1',
      productCode: 'CAM01',
      productName: 'Câmera',
      onHandQuantity: 3,
      inTransitQuantity: 1,
      requestedQuantity: 3,
      installedQuantity: 8,
    });
    expect(result.totals).toEqual({
      onHandTotal: 3,
      inTransitTotal: 1,
      requestedTotal: 3,
      installedTotal: 8,
      activeServicesTotal: 6,
    });
  });
});
