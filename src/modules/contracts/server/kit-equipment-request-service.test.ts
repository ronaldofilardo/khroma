import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { accountId, productId, session } from './equipment-kit-test-fixtures';
import {
  createCatalogRequestEquipment,
  expandKitMembers,
} from './kit-equipment-request-service';

describe('kit-equipment-request-service', () => {
  it('cria ContractItem sem serialNumber e status DESLIGADO para item fora de estoque', async () => {
    const createMock = vi.fn().mockResolvedValue({ id: 'asset-req-1' });
    const fakeTx = {
      product: {
        findFirst: vi.fn().mockResolvedValue({ id: productId, code: 'KME-0205', isHardware: true }),
      },
      contractItem: { create: createMock },
    } as unknown as TenantTransaction;

    const created = await createCatalogRequestEquipment(
      fakeTx,
      session,
      accountId,
      'kit-1',
      { kind: 'catalogRequest', productId, description: 'Câmera garagem', quantity: 1, serviceIds: [] },
      new Date('2026-12-07T12:00:00.000Z'),
    );

    expect(created).toEqual({
      id: 'asset-req-1',
      productId,
      productCode: 'KME-0205',
      status: 'DESLIGADO',
    });
    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ serialNumber: null, status: 'DESLIGADO' }),
    });
  });

  it('expande catalogRequest com quantity > 1 em ativos individuais numerados', () => {
    const expanded = expandKitMembers([
      { kind: 'catalogRequest', productId, description: 'Câmera', quantity: 3, serviceIds: [] },
    ]);

    expect(expanded).toMatchObject([
      { description: 'Câmera #1' },
      { description: 'Câmera #2' },
      { description: 'Câmera #3' },
    ]);
  });
});
