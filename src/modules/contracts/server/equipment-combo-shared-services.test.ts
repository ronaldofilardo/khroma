import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  mocks,
  productId,
  resetEquipmentComboMocks,
  serviceId,
  session,
  comboId,
} from './equipment-combo-test-fixtures';
import { createEquipmentCombo } from './equipment-combo-service';

beforeEach(resetEquipmentComboMocks);

describe('equipment combo shared services', () => {
  it('creates a shared service once at combo level for multiple equipment members', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId,
      code: 'SVC-1',
      name: 'Monitoramento',
      licensePrices: [
        { validFrom: new Date('2020-01-01T00:00:00.000Z'), validTo: null, amount: 25 },
      ],
    });

    const result = await createEquipmentCombo(session, {
      consumerAccountId: accountId,
      name: 'Combo portaria',
      items: [
        {
          kind: 'catalog',
          productId,
          description: 'Totem portaria',
          serialNumber: 'SN-1',
        },
        {
          kind: 'catalog',
          productId,
          description: 'Câmera lateral',
          serialNumber: 'SN-2',
        },
      ],
      serviceIds: [serviceId],
    });

    expect(result.members).toHaveLength(2);
    expect(result.services).toHaveLength(1);
    expect(mocks.tx.product.findFirst).toHaveBeenCalledTimes(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledTimes(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        productId: serviceId,
        equipmentComboId: comboId,
        status: 'DESLIGADO',
        enabledAt: null,
        disabledAt: expect.any(Date),
      }),
    });
  });
});
