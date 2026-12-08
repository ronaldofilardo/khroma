import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { assignHardwareSerialToItem } from './assign-hardware-serial-service';

beforeEach(resetContractsHarness);

describe('assignHardwareSerialToItem', () => {
  it('vincula o S/N ao ativo e baixa o estoque consignado', async () => {
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: data.ASSET_ID,
        organizationId: 'org-1',
        consumerAccountId: data.ACCOUNT_ID,
        serialNumber: null,
        replacedByItemId: null,
        product: { id: data.PRODUCT_ID, code: 'HW-9', name: 'Roteador X', isHardware: true },
        consumerAccount: { id: data.ACCOUNT_ID, name: 'Conta Alpha' },
      })
      .mockResolvedValueOnce(null);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
      productId: data.PRODUCT_ID,
    });
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.contractItem.update.mockResolvedValue({ id: data.ASSET_ID, serialNumber: 'SN-NEW' });

    const result = await assignHardwareSerialToItem(data.buildSession(), {
      itemId: data.ASSET_ID,
      serialNumber: 'SN-NEW',
    });

    expect(result.serialNumber).toBe('SN-NEW');
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledTimes(1);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: data.ASSET_ID },
      data: { serialNumber: 'SN-NEW' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'ASSIGN_HARDWARE_SERIAL' }),
    });
  });

  it('recusa ativo que já possui número de série', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValue({
      id: data.ASSET_ID,
      organizationId: 'org-1',
      consumerAccountId: data.ACCOUNT_ID,
      serialNumber: 'SN-OLD',
      replacedByItemId: null,
      product: { id: data.PRODUCT_ID, code: 'HW-9', name: 'Roteador X', isHardware: true },
      consumerAccount: { id: data.ACCOUNT_ID, name: 'Conta Alpha' },
    });

    await expect(
      assignHardwareSerialToItem(data.buildSession(), {
        itemId: data.ASSET_ID,
        serialNumber: 'SN-NEW',
      }),
    ).rejects.toThrow('já possui número de série');
  });

  it('recusa serial de outro modelo', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValue({
      id: data.ASSET_ID,
      organizationId: 'org-1',
      consumerAccountId: data.ACCOUNT_ID,
      serialNumber: null,
      replacedByItemId: null,
      product: { id: data.PRODUCT_ID, code: 'HW-9', name: 'Roteador X', isHardware: true },
      consumerAccount: { id: data.ACCOUNT_ID, name: 'Conta Alpha' },
    });
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
      productId: 'another-product-id',
    });

    await expect(
      assignHardwareSerialToItem(data.buildSession(), {
        itemId: data.ASSET_ID,
        serialNumber: 'SN-NEW',
      }),
    ).rejects.toThrow('pertence a outro modelo');
  });
});
