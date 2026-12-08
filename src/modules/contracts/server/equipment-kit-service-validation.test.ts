import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  lockConsumerAccount,
  mocks,
  productId,
  resetEquipmentKitMocks,
  serviceId,
  session,
} from './equipment-kit-test-fixtures';
import { createEquipmentKit } from './equipment-kit-service';

beforeEach(resetEquipmentKitMocks);

describe('equipment kit service validation', () => {
  it('rejects duplicate services in a kit', async () => {
    await expect(
      createEquipmentKit(session, {
        consumerAccountId: accountId,
        name: 'Kit portaria',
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
    ).rejects.toThrow('Dados inválidos para o kit.');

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
      createEquipmentKit(session, {
        consumerAccountId: accountId,
        name: 'Kit portaria',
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
