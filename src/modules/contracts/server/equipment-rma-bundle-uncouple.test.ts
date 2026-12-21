import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { uncoupleBundleComponentsOnRma } from './equipment-rma-bundle-uncouple';

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  movementCreateMany: vi.fn(),
}));

const tx = {
  equipmentInventory: { findMany: mocks.findMany, updateMany: mocks.updateMany },
  equipmentMovement: { createMany: mocks.movementCreateMany },
} as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('uncoupleBundleComponentsOnRma', () => {
  it('filtra apenas componentes saudáveis e registra EquipmentMovement ao desacoplar', async () => {
    mocks.findMany.mockResolvedValue([{ id: 'comp-1', status: 'INSTALADO' }]);
    mocks.updateMany.mockResolvedValue({ count: 1 });

    await uncoupleBundleComponentsOnRma(tx, {
      parentInventoryId: 'parent-1',
      organizationId: 'org-1',
      actorId: 'user-1',
      oldSerial: 'SN-OLD',
    });

    expect(mocks.findMany).toHaveBeenCalledWith({
      where: {
        parentInventoryId: 'parent-1',
        assignedOrgId: 'org-1',
        status: { notIn: ['RMA_DEFEITO', 'BAIXADO'] },
      },
      select: { id: true, status: true },
    });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['comp-1'] } },
      data: expect.objectContaining({ parentInventoryId: null, status: 'CONSIGNADO_INTEGRADOR' }),
    });
    expect(mocks.movementCreateMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          inventoryId: 'comp-1',
          fromStatus: 'INSTALADO',
          toStatus: 'CONSIGNADO_INTEGRADOR',
        }),
      ],
    });
  });

  it('não faz update nem grava movimento quando não há componentes saudáveis', async () => {
    mocks.findMany.mockResolvedValue([]);
    await uncoupleBundleComponentsOnRma(tx, {
      parentInventoryId: 'parent-1',
      organizationId: 'org-1',
      actorId: 'user-1',
      oldSerial: 'SN-OLD',
    });
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.movementCreateMany).not.toHaveBeenCalled();
  });
});
