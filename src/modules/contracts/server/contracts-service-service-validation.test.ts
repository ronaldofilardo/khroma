import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { createContractItem } from './contract-item-create-service';

beforeEach(resetContractsHarness);

describe("Ativos do Integrador: validação de serviços", () => {
it('recusa serviço acoplado a equipamento pai quando não homologado no cardápio', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    const PARENT_HARDWARE_ID = '88888888-8888-4888-8888-888888888888';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({
      id: PARENT_EQUIPMENT_ID,
      productId: PARENT_HARDWARE_ID,
      product: { isHardware: true, hardwareCategory: 'CAMERA', hasComodato: true },
    });
    harness.tx.productServiceLink.findFirst.mockResolvedValue(null);

    await expect(
      createContractItem(data.buildSession(), {
        ...data.validInput,
        productId: data.SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('não está homologado no cardápio'),
    });
  });

it('recusa serviço já associado ao mesmo equipamento (duplicidade)', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    const PARENT_HARDWARE_ID = '88888888-8888-4888-8888-888888888888';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_EQUIPMENT_ID,
        productId: PARENT_HARDWARE_ID,
        product: { isHardware: true, hardwareCategory: 'CAMERA', hasComodato: true },
      })
      .mockResolvedValueOnce({ id: 'existing-child-item-id' });
    harness.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    await expect(
      createContractItem(data.buildSession(), {
        ...data.validInput,
        productId: data.SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: expect.stringContaining('já está associado a este equipamento'),
    });
  });

it('recusa vínculo a equipamento pai inexistente na conta', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValue(null);

    await expect(
      createContractItem(data.buildSession(), {
        ...data.validInput,
        productId: data.SERVICE_ID,
        parentItemId: PARENT_EQUIPMENT_ID,
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Equipamento pai selecionado não encontrado nesta conta.',
    });
  });

  it('permite qualquer serviço ativo em equipamento Não Khroma (hasComodato false sem cardápio)', async () => {
    const PARENT_EQUIPMENT_ID = '99999999-9999-4999-8999-999999999999';
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst
      .mockResolvedValueOnce({
        id: PARENT_EQUIPMENT_ID,
        productId: 'non-khroma-prod-id',
        product: { isHardware: true, hardwareCategory: 'CAMERA', hasComodato: false },
      })
      .mockResolvedValueOnce(null);
    harness.tx.productServiceLink.count.mockResolvedValueOnce(0);
    harness.tx.contractItem.create.mockResolvedValue({ id: 'srv-1', parentItemId: PARENT_EQUIPMENT_ID });

    await createContractItem(data.buildSession(), {
      ...data.validInput,
      productId: data.SERVICE_ID,
      parentItemId: PARENT_EQUIPMENT_ID,
    });

    expect(harness.tx.contractItem.create).toHaveBeenCalledTimes(1);
  });
});
