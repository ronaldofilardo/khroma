import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { markInventoryInstalled, releaseInventoryToConsigned } from './contract-inventory-sync';
import { deleteContractItem } from './contract-item-delete-service';

const FROZEN_NOW = new Date('2026-12-08T12:00:00.000Z');

beforeEach(resetContractsHarness);

describe('Propagação de bundleComponents e limpeza de pedidos no soft-delete', () => {
  it('markInventoryInstalled propaga INSTALADO para bundleComponents do kit', async () => {
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: 'parent-1',
      bundleComponents: [{ id: 'cam-1' }, { id: 'cam-2' }],
    });

    await markInventoryInstalled(harness.tx as unknown as TenantTransaction, {
      serialNumber: 'TOT-01',
      organizationId: 'org-1',
      consumerAccountId: data.ACCOUNT_ID,
      tracked: true,
      now: FROZEN_NOW,
    });

    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['cam-1', 'cam-2'] },
        parentInventoryId: 'parent-1',
        assignedOrgId: 'org-1',
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
      },
      data: {
        currentConsumerAccountId: data.ACCOUNT_ID,
        status: 'INSTALADO',
        installedAt: FROZEN_NOW,
      },
    });
  });

  it('releaseInventoryToConsigned libera bundleComponents do kit', async () => {
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      id: 'parent-1',
      bundleComponents: [{ id: 'cam-1' }],
    });
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({ count: 1 });

    await releaseInventoryToConsigned(harness.tx as unknown as TenantTransaction, {
      serialNumber: 'TOT-01',
      organizationId: 'org-1',
      consumerAccountId: data.ACCOUNT_ID,
    });

    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['cam-1'] },
        parentInventoryId: 'parent-1',
        assignedOrgId: 'org-1',
        currentConsumerAccountId: data.ACCOUNT_ID,
        status: 'INSTALADO',
      },
      data: {
        status: 'CONSIGNADO_INTEGRADOR',
        currentConsumerAccountId: null,
        installedAt: null,
        activationStatus: null,
      },
    });
  });

  it('deleteContractItem cancela EquipmentRequest PENDENTE sem fulfillments', async () => {
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({ consumerAccountId: data.ACCOUNT_ID })
      .mockResolvedValueOnce({
        id: data.ASSET_ID,
        consumerAccountId: data.ACCOUNT_ID,
        organizationId: 'org-1',
        productId: data.PRODUCT_ID,
        serialNumber: null,
        status: 'DESLIGADO',
        description: 'Totem pendente',
        product: { code: 'TOT01', name: 'Totem' },
        consumerAccount: { id: data.ACCOUNT_ID, name: 'Conta Alpha' },
        childServices: [],
        replacedFromItem: null,
        replacedByItemId: null,
      });

    harness.tx.equipmentRequest.findMany.mockResolvedValueOnce([
      { id: 'req-open-1', requestCode: 'REQ-001', status: 'PENDENTE', _count: { fulfillments: 0 } },
    ]);

    await deleteContractItem(data.buildSession(), { itemId: data.ASSET_ID });

    expect(harness.tx.equipmentRequest.updateMany).toHaveBeenCalledWith({
      where: {
        id: { in: ['req-open-1'] },
        status: 'PENDENTE',
      },
      data: expect.objectContaining({ status: 'CANCELADO', updatedBy: 'actor-1' }),
    });
  });
});
