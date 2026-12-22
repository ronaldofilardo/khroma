import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { createContractItem } from './contract-item-create-service';

beforeEach(resetContractsHarness);

describe("Ativos do Integrador: serviços vinculados", () => {
it('cria serviços vinculados como filhos do ativo', async () => {
    const linkedService = {
      id: data.SERVICE_ID,
      code: 'SRV-1',
      name: 'Suporte Remoto',
      licensePrices: [
        { validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 50 },
      ],
    };
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.product.findFirst.mockResolvedValueOnce(data.serviceProduct);
    harness.tx.product.findMany.mockResolvedValueOnce([linkedService]);
    harness.tx.contractItem.create
      .mockResolvedValueOnce(data.assetRecord)
      .mockResolvedValueOnce({ id: 'child-1', status: 'DESLIGADO' });

    await createContractItem(data.buildSession(), {
      ...data.validInput,
      serviceIds: [data.SERVICE_ID],
    });

    expect(harness.tx.contractItem.create).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({
        parentItemId: data.ASSET_ID,
        productId: data.SERVICE_ID,
        status: 'DESLIGADO',
      }),
    });
  });

it('permite vincular serviço diretamente a equipamento pai existente (Khroma ou Não-Khroma)', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_EQUIPMENT_ID,
        productId: 'parent-hardware-id',
        product: { isHardware: true, hardwareCategory: 'CAMERA', hasComodato: true },
      })
      .mockResolvedValueOnce(null);
    harness.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });
    harness.tx.contractItem.create.mockResolvedValue({ id: 'srv-item-1', parentItemId: PARENT_EQUIPMENT_ID });

    await createContractItem(data.buildSession(), {
      ...data.validInput,
      productId: data.SERVICE_ID,
      parentItemId: PARENT_EQUIPMENT_ID,
    });

    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        parentItemId: PARENT_EQUIPMENT_ID,
        productId: data.serviceProduct.id,
      }),
    });
  });

it('recusa serviços adicionais que não constam no cardápio homologado do hardware', async () => {
    const HOMOLOGADO_ID = '11111111-1111-4111-8111-111111111111';
    const DESCONHECIDO_ID = '22222222-2222-4222-8222-222222222222';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue({ ...data.serviceProduct, isHardware: true });
    harness.tx.contractItem.findFirst.mockResolvedValue(null);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });
    harness.tx.productServiceLink.findMany.mockResolvedValue([{ serviceId: HOMOLOGADO_ID }]);

    await expect(
      createContractItem(data.buildSession(), {
        ...data.validInput,
        serialNumber: 'SN-12345',
        serviceIds: [DESCONHECIDO_ID],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('não pertencem ao cardápio homologado'),
    });
  });
});
