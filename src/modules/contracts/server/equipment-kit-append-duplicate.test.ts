import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  kitId,
  mocks,
  productId,
  resetEquipmentKitMocks,
  serviceId,
  session,
} from './equipment-kit-test-fixtures';
import { appendToEquipmentKit } from './equipment-kit-append-service';

beforeEach(resetEquipmentKitMocks);

describe('appendToEquipmentKit duplicate shared/required guard', () => {
  it('rejects appending hardware whose mandatory basic service already exists as shared in the kit', async () => {
    mocks.tx.equipmentKit.findFirst.mockResolvedValue({ id: kitId, name: 'Kit portaria' });
    mocks.tx.contractItem.findMany.mockResolvedValue([
      { parentItemId: null, productId: serviceId, product: { isHardware: false } },
    ]);
    mocks.tx.productServiceLink.findMany.mockResolvedValue([
      { hardwareId: productId, serviceId, kind: 'OBRIGATORIO' },
    ]);
    mocks.tx.product.findMany.mockResolvedValue([
      {
        id: serviceId,
        code: 'KMS-0104',
        name: 'Vigilância Colaborativa',
        isHardware: false,
        licensePrices: [{ termMonths: 24, amount: 39, validFrom: new Date('2026-01-01'), validTo: null }],
      },
    ]);

    await expect(
      appendToEquipmentKit(session, {
        consumerAccountId: accountId,
        kitId,
        items: [{ kind: 'catalog', productId, description: 'Roteador 4G', serialNumber: 'SN-200', serviceIds: [] }],
        serviceIds: [],
      }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Um serviço básico do equipamento já existe como serviço compartilhado neste kit.',
    });
  });
});
