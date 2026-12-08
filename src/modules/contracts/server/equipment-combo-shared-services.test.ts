import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId, mocks, productId, resetEquipmentComboMocks, serviceId, session, comboId,
} from './equipment-combo-test-fixtures';
import { createEquipmentCombo } from './equipment-combo-service';

beforeEach(resetEquipmentComboMocks);

function buildValidCatalogCombo(serviceIds: string[], name = 'Combo portaria') {
  return {
    consumerAccountId: accountId,
    name,
    items: [
      { kind: 'catalog' as const, productId, description: 'Totem portaria', serialNumber: 'SN-1' },
      { kind: 'catalog' as const, productId, description: 'Câmera lateral', serialNumber: 'SN-2' },
    ],
    serviceIds,
  };
}

describe('equipment combo shared services', () => {
  it('cria servico compartilhado compativel com preco vigente uma vez por combo', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento',
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    const result = await createEquipmentCombo(session, buildValidCatalogCombo([serviceId]));

    expect(result.members).toHaveLength(2);
    expect(result.services).toHaveLength(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: serviceId, equipmentComboId: comboId, status: 'DESLIGADO',
      }),
    });
  });

  it('rejeita servico compartilhado incompativel com os hardwares do combo', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento',
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue(null);

    await expect(
      createEquipmentCombo(session, buildValidCatalogCombo([serviceId])),
    ).rejects.toThrow('não é compatível');
  });

  it('rejeita servico compartilhado sem preco vigente', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento', licensePrices: [],
    });

    await expect(
      createEquipmentCombo(session, buildValidCatalogCombo([serviceId])),
    ).rejects.toThrow('sem preço de licença vigente');
  });

  it('trunca descricao de servico compartilhado para caber em VarChar(200)', async () => {
    const longName = 'A'.repeat(150);
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: longName,
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    await createEquipmentCombo(session, buildValidCatalogCombo([serviceId], 'Combo '.repeat(25)));

    const payload = mocks.tx.contractItem.create.mock.calls[0]?.[0] as { data: { description: string } };
    expect(payload.data.description.length).toBeLessThanOrEqual(200);
  });
});
