import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  kitId,
  createKitEquipmentEntryMock,
  lockConsumerAccount,
  productId,
  reconcileConsumerAccountCrmService,
  resetEquipmentKitMocks,
  session,
} from './equipment-kit-test-fixtures';
import { createEquipmentKit } from './equipment-kit-service';

beforeEach(resetEquipmentKitMocks);

describe('equipment kit members', () => {
  it('creates multiple equipment members under one persistent kit', async () => {
    const result = await createEquipmentKit(session, {
      consumerAccountId: accountId,
      name: 'Kit portaria',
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
      serviceIds: [],
    });

    expect(result.kit.id).toBe(kitId);
    expect(result.members).toHaveLength(2);
    expect(createKitEquipmentEntryMock).toHaveBeenCalledTimes(2);
    expect(createKitEquipmentEntryMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      session,
      accountId,
      kitId,
      expect.objectContaining({ serialNumber: 'SN-1' }),
      expect.any(Date),
    );
    expect(lockConsumerAccount).toHaveBeenCalledWith(expect.anything(), accountId);
    expect(reconcileConsumerAccountCrmService).toHaveBeenCalledWith(
      expect.anything(),
      session,
      accountId,
      expect.any(Date),
    );
  });
});
