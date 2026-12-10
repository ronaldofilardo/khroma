import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { accountId, productId, session } from './equipment-kit-test-fixtures';
import {
  createCatalogRequestEquipment,
  createEquipmentRequestsForKitAssets,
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

  it('cria 1 EquipmentRequest por ativo com contractItemId para o Distribuidor', async () => {
    const requestCreateMock = vi.fn().mockResolvedValue({ id: 'req-1' });
    const fakeTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: session.organizationId,
          managerId: 'dist-1',
          manager: { id: 'dist-1', name: 'Distribuidor SP', isDistributor: true },
        }),
      },
      equipmentRequest: { create: requestCreateMock },
    } as unknown as TenantTransaction;

    const count = await createEquipmentRequestsForKitAssets(
      fakeTx,
      session,
      accountId,
      'Portaria',
      [
        { assetId: 'asset-1', productId },
        { assetId: 'asset-2', productId },
      ],
    );

    expect(count).toBe(2);
    expect(requestCreateMock).toHaveBeenCalledTimes(2);
    expect(requestCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'GESTOR_DISTRIBUIDOR',
        targetOrgId: 'dist-1',
        productId,
        quantity: 1,
        consumerAccountId: accountId,
        contractItemId: 'asset-1',
      }),
    });
  });

  it('direciona para SUPORTE_CENTRAL quando o gestor não é distribuidor', async () => {
    const requestCreateMock = vi.fn().mockResolvedValue({ id: 'req-2' });
    const fakeTx = {
      organization: {
        findUnique: vi.fn().mockResolvedValue({
          id: session.organizationId,
          managerId: 'gestor-1',
          manager: { id: 'gestor-1', name: 'Gestor Regional', isDistributor: false },
        }),
      },
      equipmentRequest: { create: requestCreateMock },
    } as unknown as TenantTransaction;

    const count = await createEquipmentRequestsForKitAssets(fakeTx, session, accountId, 'Portaria', [
      { assetId: 'asset-3', productId },
    ]);

    expect(count).toBe(1);
    expect(requestCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'SUPORTE_CENTRAL',
        targetOrgId: null,
        quantity: 1,
        contractItemId: 'asset-3',
      }),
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
