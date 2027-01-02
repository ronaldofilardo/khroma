import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { deleteContractItem } from './contract-item-delete-service';

beforeEach(resetContractsHarness);

describe("Remoção e devolução ao estoque", () => {
it('devolve equipamento ao estoque consignado do integrador ao remover ativo', async () => {
    const ASSET_TO_DELETE_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
    const deleteAsset = {
      id: ASSET_TO_DELETE_ID,
      consumerAccountId: data.ACCOUNT_ID,
      organizationId: 'org-1',
      productId: data.PRODUCT_ID,
      serialNumber: 'SN-TESTE-999',
      status: 'LIGADO',
      description: 'Totem de Entrada',
      product: { code: 'TOT01', name: 'Totem com camera' },
      consumerAccount: { id: data.ACCOUNT_ID, name: 'Condomínio Village' },
      childServices: [],
      replacedFromItem: null,
      replacedByItemId: null,
    };
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({ consumerAccountId: data.ACCOUNT_ID })
      .mockResolvedValueOnce(deleteAsset)
      .mockResolvedValueOnce(null);

    const result = await deleteContractItem(data.buildSession(), { itemId: ASSET_TO_DELETE_ID });

    expect(result.id).toBe(ASSET_TO_DELETE_ID);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: ASSET_TO_DELETE_ID },
      data: {
        status: 'DESLIGADO',
        activationStatus: 'DESATIVADO',
        disabledAt: expect.any(Date),
        deletedAt: expect.any(Date),
        updatedBy: 'actor-1',
        installationPointId: null,
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        addressSnapshot: null,
      },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: {
        serialNumber: 'SN-TESTE-999',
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
});
