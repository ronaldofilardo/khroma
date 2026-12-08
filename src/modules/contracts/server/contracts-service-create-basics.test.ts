import { beforeEach, describe, expect, it } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import * as data from './contracts-service-test-data';
import { createContractItem } from './contract-item-create-service';

beforeEach(resetContractsHarness);

describe("Ativos do Integrador: criação e hardware", () => {
it('cria ativo DESLIGADO por padrão e audita', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.contractItem.create.mockResolvedValue({ ...data.assetRecord, status: 'DESLIGADO' });

    const result = await createContractItem(data.buildSession(), data.validInput);

    expect(result.status).toBe('DESLIGADO');
    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: 'org-1',
        consumerAccountId: data.ACCOUNT_ID,
        productId: data.PRODUCT_ID,
        serialNumber: null,
        status: 'DESLIGADO',
        enabledAt: null,
      }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'CREATE_CONTRACT_ASSET', entityType: 'ContractItem' }),
    });
    expect(harness.permissions).toEqual(['conta:manage']);
  });

it('ignora status LIGADO no payload: a criação nasce sempre DESLIGADO', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.serviceProduct);
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.contractItem.create.mockResolvedValue({ ...data.assetRecord, status: 'DESLIGADO' });

    await createContractItem(data.buildSession(), { ...data.validInput, status: 'LIGADO' });

    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: expect.any(Date),
      }),
    });
  });

it('cria ativo DESLIGADO mesmo sem preço de licença vigente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue({
      ...data.serviceProduct,
      licensePrices: [],
    });
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({ id: 'existing-eq-1' });
    harness.tx.contractItem.create.mockResolvedValue({ ...data.assetRecord, status: 'DESLIGADO' });

    const result = await createContractItem(data.buildSession(), data.validInput);

    expect(result.status).toBe('DESLIGADO');
    expect(harness.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: 'DESLIGADO', enabledAt: null }),
    });
  });

it('exige número de série em equipamento físico', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.hardwareProduct);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });

    await expect(createContractItem(data.buildSession(), data.validInput)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'O Número de Série (S/N) é obrigatório para equipamentos físicos.',
      details: { serialNumber: ['Informe o Número de Série (S/N) do equipamento.'] },
    });
  });

it('recusa número de série já ativo em outro cliente', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue(data.accountRecord);
    harness.tx.product.findFirst.mockResolvedValue(data.hardwareProduct);
    harness.tx.equipmentInventory.findUnique.mockResolvedValue({
      assignedOrgId: 'org-1',
      status: 'CONSIGNADO_INTEGRADOR',
      currentConsumerAccountId: null,
      parentInventoryId: null,
    });
    harness.tx.contractItem.findFirst.mockResolvedValue({
      consumerAccount: { name: 'Cliente Beta' },
      product: { name: 'Roteador X' },
    });

    await expect(
      createContractItem(data.buildSession(), { ...data.validInput, serialNumber: 'SN-001' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message:
        'O Número de Série (S/N) "SN-001" já está ativo no cliente "Cliente Beta" (Roteador X).',
      details: { serialNumber: ['Número de série duplicado já em uso por outro cliente.'] },
    });
    expect(harness.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
