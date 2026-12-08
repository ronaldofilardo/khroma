import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  comboId,
  createComboEquipmentEntryMock,
  mocks,
  oldItemId,
  productId,
  reconcileConsumerAccountCrmService,
  resetEquipmentComboMocks,
  session,
} from './equipment-combo-test-fixtures';
import { replaceComboEquipment } from './equipment-replacement-service';

beforeEach(resetEquipmentComboMocks);

describe('equipment combo replacement', () => {
  it('replaces one member, preserving the combo and linking the history', async () => {
    const result = await replaceComboEquipment(session, {
      consumerAccountId: accountId,
      oldItemId,
      replacement: {
        kind: 'catalog',
        productId,
        description: 'Totem substituto',
        serialNumber: 'NEW-SN',
      },
    });

    expect(result.id).toBe('replacement-item');
    expect(mocks.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: oldItemId },
      data: { status: 'DESLIGADO', activationStatus: 'DESATIVADO', disabledAt: expect.any(Date) },
    });
    expect(mocks.tx.equipmentInventory.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ serialNumber: 'OLD-SN', currentConsumerAccountId: accountId }),
        data: expect.objectContaining({ status: 'RMA_DEFEITO', replacedBySerial: 'NEW-SN' }),
      }),
    );
    expect(mocks.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: oldItemId },
      data: { replacedByItemId: 'replacement-item' },
    });
    expect(createComboEquipmentEntryMock).toHaveBeenCalledWith(
      expect.anything(),
      session,
      accountId,
      comboId,
      expect.objectContaining({ serialNumber: 'NEW-SN' }),
      expect.any(Date),
    );
    expect(reconcileConsumerAccountCrmService).toHaveBeenCalled();
  });
});
