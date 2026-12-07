import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  lockConsumerAccount,
  mocks,
  productId,
  resetEquipmentComboMocks,
  serviceId,
  session,
} from './equipment-combo-test-fixtures';
import { createEquipmentCombo } from './equipment-combo-service';

beforeEach(resetEquipmentComboMocks);

describe('equipment combo service validation', () => {
  it('rejects duplicate services in a combo', async () => {
    await expect(
      createEquipmentCombo(session, {
        consumerAccountId: accountId,
        name: 'Combo portaria',
        items: [
          {
            kind: 'catalog',
            productId,
            description: 'Totem portaria',
            serialNumber: 'SN-1',
          },
        ],
        serviceIds: [serviceId, serviceId],
      }),
    ).rejects.toThrow('Dados inválidos para a personalização.');

    expect(lockConsumerAccount).not.toHaveBeenCalled();
  });

  it('does not allow the system-managed CRM service to be selected', async () => {
    mocks.tx.product.findFirst.mockResolvedValue({
      id: serviceId,
      code: 'KMS-0101',
      name: 'Licença CRM',
      licensePrices: [],
    });

    await expect(
      createEquipmentCombo(session, {
        consumerAccountId: accountId,
        name: 'Combo portaria',
        items: [
          {
            kind: 'catalog',
            productId,
            description: 'Totem portaria',
            serialNumber: 'SN-1',
          },
        ],
        serviceIds: [serviceId],
      }),
    ).rejects.toThrow('Serviço homologado não encontrado.');

    expect(mocks.tx.contractItem.create).not.toHaveBeenCalled();
  });
});
