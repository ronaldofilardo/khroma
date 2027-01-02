import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { assertHardwareSerialAvailable } from './contract-item-serial-service';
import { updateContractItem } from './contract-item-update-service';

beforeEach(resetContractsHarness);

describe('Contract Inventory Sync & Serial Guard', () => {
  it('rejeita serial inexistente no estoque para hardware rastreado Khroma', async () => {
    harness.tx.equipmentInventory.findUnique.mockResolvedValue(null);

    await expect(
      assertHardwareSerialAvailable(
        harness.tx as unknown as TenantTransaction,
        { isHardware: true, code: 'TOT01' },
        'SN-MISSING',
        'org-1',
      ),
    ).rejects.toThrow('não foi encontrado no estoque consignado');
  });

  it('rejeita serial ainda em transito (nao confirmado em CONSIGNADO_INTEGRADOR)', async () => {
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'EM_TRANSITO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });

    await expect(
      assertHardwareSerialAvailable(
        harness.tx as unknown as TenantTransaction,
        { isHardware: true, code: 'TOT01' },
        'SN-TRANSIT',
        'org-1',
      ),
    ).rejects.toThrow('CONSIGNADO_INTEGRADOR');
  });

  it('permite hardware de terceiros (codigo EXT-) mesmo sem inventario central', async () => {
    harness.tx.equipmentInventory.findUnique.mockResolvedValue(null);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(
      assertHardwareSerialAvailable(
        harness.tx as unknown as TenantTransaction,
        { isHardware: true, code: 'EXT-CAM-01' },
        'SN-EXT-01',
        'org-1',
      ),
    ).resolves.toBeUndefined();
  });

  it('sincroniza inventario ao alterar serialNumber em updateContractItem', async () => {
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({ consumerAccountId: data.ACCOUNT_ID })
      .mockResolvedValueOnce({
        id: data.ASSET_ID,
        organizationId: 'org-1',
        consumerAccountId: data.ACCOUNT_ID,
        description: 'Totem Portaria',
        serialNumber: 'SN-OLD',
        status: 'DESLIGADO',
        replacedByItemId: null,
        product: { id: data.PRODUCT_ID, code: 'TOT01', name: 'Totem', isHardware: true },
        consumerAccount: { id: data.ACCOUNT_ID, name: 'Conta Alpha' },
      })
      .mockResolvedValueOnce(null);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.contractItem.update.mockResolvedValue({
      id: data.ASSET_ID,
      description: 'Totem Portaria',
      serialNumber: 'SN-NEW',
    });

    await updateContractItem(data.buildSession(), {
      itemId: data.ASSET_ID,
      description: 'Totem Portaria',
      serialNumber: 'SN-NEW',
    });

    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledTimes(2);
  });
});
