import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { accountId, productId, session } from './equipment-combo-test-fixtures';
import {
  createCatalogRequestEquipment,
  createGroupedEquipmentRequestsForCombo,
  expandComboMembers,
} from './combo-equipment-request-service';

describe('combo-equipment-request-service', () => {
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
      'combo-1',
      { kind: 'catalogRequest', productId, description: 'Câmera garagem', quantity: 1 },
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

  it('agrupa 2 unidades do mesmo modelo em 1 EquipmentRequest para o Distribuidor', async () => {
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

    const count = await createGroupedEquipmentRequestsForCombo(fakeTx, session, accountId, 'Portaria', [
      { kind: 'catalogRequest', productId, description: 'Cam', quantity: 6 },
    ]);

    expect(count).toBe(1);
    expect(requestCreateMock).toHaveBeenCalledTimes(1);
    expect(requestCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'GESTOR_DISTRIBUIDOR',
        targetOrgId: 'dist-1',
        productId,
        quantity: 6,
        consumerAccountId: accountId,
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

    const count = await createGroupedEquipmentRequestsForCombo(fakeTx, session, accountId, 'Portaria', [
      { kind: 'catalogRequest', productId, description: 'Cam 1', quantity: 1 },
    ]);

    expect(count).toBe(1);
    expect(requestCreateMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        destination: 'SUPORTE_CENTRAL',
        targetOrgId: null,
        quantity: 1,
      }),
    });
  });

  it('expande catalogRequest com quantity > 1 em ativos individuais numerados', () => {
    const expanded = expandComboMembers([
      { kind: 'catalogRequest', productId, description: 'Câmera', quantity: 3 },
    ]);

    expect(expanded.map((entry) => entry.description)).toEqual([
      'Câmera #1',
      'Câmera #2',
      'Câmera #3',
    ]);
  });
});
