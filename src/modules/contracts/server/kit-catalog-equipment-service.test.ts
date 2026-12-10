import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  accountId,
  kitId,
  mocks,
  productId,
  resetEquipmentKitMocks,
  session,
} from './equipment-kit-test-fixtures';
import { createCatalogEquipment } from './kit-catalog-equipment-service';

const NOW = new Date('2026-11-29T12:00:00.000Z');

beforeEach(resetEquipmentKitMocks);

describe('createCatalogEquipment (invariante: nasce DESLIGADO)', () => {
  it('cria o equipamento do kit DESLIGADO mesmo com preço vigente', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: productId,
      code: 'HW-1',
      name: 'Totem',
      isHardware: true,
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 70 }],
    });
    mocks.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });
    mocks.tx.equipmentInventory.updateMany.mockResolvedValue({ count: 1 });
    mocks.tx.contractItem.findFirst.mockResolvedValue(null);
    mocks.tx.contractItem.create.mockResolvedValue({ id: 'new-eq' });

    const result = await createCatalogEquipment(
      mocks.tx as unknown as TenantTransaction,
      session,
      accountId,
      kitId,
      { kind: 'catalog', productId, description: 'Totem portaria', serialNumber: 'SN-1', serviceIds: [] },
      NOW,
    );

    expect(result.status).toBe('DESLIGADO');
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId,
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: NOW,
      }),
    });
  });

  it('recusa equipamento não homologado', async () => {
    mocks.tx.product.findFirst.mockResolvedValue(null);

    await expect(
      createCatalogEquipment(
        mocks.tx as unknown as TenantTransaction,
        session,
        accountId,
        kitId,
        { kind: 'catalog', productId, description: 'Totem portaria', serialNumber: 'SN-1', serviceIds: [] },
        NOW,
      ),
    ).rejects.toThrow('Equipamento homologado não encontrado.');
    expect(mocks.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
