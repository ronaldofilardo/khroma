import { beforeEach, describe, expect, it } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { activateServicesForCharge } from '@/modules/billing/server/service-activation-service';
import { setAssetStatus } from './contract-item-status-service';

beforeEach(resetContractsHarness);

describe('Sincronia de activationStatus em EquipmentInventory (Bloco 3)', () => {
  it('activateServicesForCharge resolve serial via parentItem e filtra assignedOrgId', async () => {
    Object.assign(harness.tx, { chargeItem: { findMany: async () => [{ contractItemId: 'ci-srv' }] } });
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'ci-srv', serialNumber: null, parentItem: { serialNumber: 'SN-KIT-1', latitude: -23.55052, longitude: -46.63331 } },
    ]);

    await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-1', organizationId: 'org-1', consumerAccountId: data.ACCOUNT_ID },
      'GATEWAY',
    );

    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-KIT-1', assignedOrgId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    });
  });

  it('setAssetStatus sincroniza DESATIVADO no EquipmentInventory do ativo', async () => {
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: data.ASSET_ID,
        organizationId: 'org-1',
        consumerAccountId: data.ACCOUNT_ID,
        status: 'LIGADO',
        activationStatus: 'ATIVO',
        replacedByItemId: null,
        serialNumber: 'SN-KIT-1',
        parentItem: null,
        product: {
          id: data.PRODUCT_ID, code: 'TOT01', name: 'Totem', isHardware: true,
          hasComodato: true, active: true,
          licensePrices: [{ validFrom: new Date('2026-01-01'), validTo: null, amount: 100 }],
        },
      })
      .mockResolvedValueOnce(null);
    harness.tx.contractItem.update.mockResolvedValue({
      id: data.ASSET_ID, status: 'DESLIGADO', activationStatus: 'DESATIVADO',
    });

    await setAssetStatus(data.buildSession(), { itemId: data.ASSET_ID, status: 'DESLIGADO' });

    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-KIT-1', assignedOrgId: 'org-1' },
      data: { activationStatus: 'DESATIVADO' },
    });
  });
});
