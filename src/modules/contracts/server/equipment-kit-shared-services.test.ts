import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId, mocks, productId, resetEquipmentKitMocks, serviceId, session, kitId,
} from './equipment-kit-test-fixtures';
import { createEquipmentKit } from './equipment-kit-service';

beforeEach(resetEquipmentKitMocks);

function buildValidCatalogKit(serviceIds: string[], name = 'Kit portaria') {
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

describe('equipment kit shared services', () => {
  it('cria servico compartilhado compativel com preco vigente uma vez por kit', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento',
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    const result = await createEquipmentKit(session, buildValidCatalogKit([serviceId]));

    expect(result.members).toHaveLength(2);
    expect(result.services).toHaveLength(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: serviceId, equipmentKitId: kitId, status: 'DESLIGADO',
      }),
    });
  });

  it('rejeita servico compartilhado incompativel com os hardwares do kit', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento',
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue(null);

    await expect(
      createEquipmentKit(session, buildValidCatalogKit([serviceId])),
    ).rejects.toThrow('não é compatível');
  });

  it('rejeita servico compartilhado sem preco vigente', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento', licensePrices: [],
    });

    await expect(
      createEquipmentKit(session, buildValidCatalogKit([serviceId])),
    ).rejects.toThrow('sem preço de licença vigente');
  });

  it('trunca descricao de servico compartilhado para caber em VarChar(200)', async () => {
    const longName = 'A'.repeat(150);
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: longName,
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });
    mocks.tx.productServiceLink.findFirst.mockResolvedValue({ id: 'link-1' });

    await createEquipmentKit(session, buildValidCatalogKit([serviceId], 'Kit '.repeat(25)));

    const payload = mocks.tx.contractItem.create.mock.calls[0]?.[0] as { data: { description: string } };
    expect(payload.data.description.length).toBeLessThanOrEqual(200);
  });

  it('permite servico compartilhado quando o kit possui apenas equipamento Nao Khroma', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId, code: 'SVC-1', name: 'Monitoramento',
      licensePrices: [{ validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 }],
    });

    const result = await createEquipmentKit(session, {
      consumerAccountId: accountId,
      name: 'Kit terceiro',
      items: [
        {
          kind: 'thirdParty',
          manufacturer: 'Intelbras',
          name: 'VIP 1230',
          serialNumber: 'SN-EXT-01',
          installationLocation: 'Portaria',
        },
      ],
      serviceIds: [serviceId],
    });

    expect(result.services).toHaveLength(1);
    expect(mocks.tx.productServiceLink.findFirst).not.toHaveBeenCalled();
  });
});
