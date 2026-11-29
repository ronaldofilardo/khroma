import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  comboId,
  createComboEquipmentEntryMock,
  lockConsumerAccount,
  productId,
  reconcileConsumerAccountCrmService,
  resetEquipmentComboMocks,
  session,
} from './equipment-combo-test-fixtures';
import { createEquipmentCombo } from './equipment-combo-service';

beforeEach(resetEquipmentComboMocks);

describe('equipment combo members', () => {
  it('creates multiple equipment members under one persistent combo', async () => {
    const result = await createEquipmentCombo(session, {
      consumerAccountId: accountId,
      name: 'Combo portaria',
      items: [
        {
          kind: 'catalog',
          productId,
          description: 'Totem portaria',
          serialNumber: 'SN-1',
          status: 'LIGADO',
        },
        {
          kind: 'catalog',
          productId,
          description: 'Câmera lateral',
          serialNumber: 'SN-2',
          status: 'LIGADO',
        },
      ],
      serviceIds: [],
    });

    expect(result.combo.id).toBe(comboId);
    expect(result.members).toHaveLength(2);
    expect(createComboEquipmentEntryMock).toHaveBeenCalledTimes(2);
    expect(createComboEquipmentEntryMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      session,
      accountId,
      comboId,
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
