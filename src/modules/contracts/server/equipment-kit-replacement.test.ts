import { beforeEach, describe, expect, it } from 'vitest';
import {
  accountId,
  kitId,
  createKitEquipmentEntryMock,
  mocks,
  oldItemId,
  productId,
  reconcileConsumerAccountCrmService,
  resetEquipmentKitMocks,
  session,
} from './equipment-kit-test-fixtures';
import { replaceKitEquipment } from './equipment-replacement-service';

beforeEach(resetEquipmentKitMocks);

describe('equipment kit replacement', () => {
  it('replaces one member, preserving the kit and linking the history', async () => {
    const result = await replaceKitEquipment(session, {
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
    expect(createKitEquipmentEntryMock).toHaveBeenCalledWith(
      expect.anything(),
      session,
      accountId,
      kitId,
      expect.objectContaining({ serialNumber: 'NEW-SN' }),
      expect.any(Date),
    );
    expect(reconcileConsumerAccountCrmService).toHaveBeenCalled();
  });

  it('migra automaticamente os serviços compatíveis do equipamento substituído para o novo', async () => {
    mocks.tx.contractItem.findMany.mockResolvedValueOnce([
      { id: 'c1', product: { id: 'srv-x', code: 'SRV-X', name: 'Gravação', active: true, deletedAt: null, isHardware: false } },
      { id: 'c2', product: { id: 'srv-incomp', code: 'SRV-INCOMP', name: 'Antigo', active: true, deletedAt: null, isHardware: false } },
    ]);
    mocks.tx.productServiceLink.findMany.mockResolvedValueOnce([{ serviceId: 'srv-x' }]);

    const result = await replaceKitEquipment(session, {
      consumerAccountId: accountId,
      oldItemId,
      replacement: { kind: 'catalog', productId, description: 'Câmera nova', serialNumber: 'NEW-SN-2' },
    });

    expect(result.migratedServices).toHaveLength(1);
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        parentItemId: 'replacement-item',
        equipmentKitId: kitId,
        productId: 'srv-x',
        description: 'Gravação',
      }),
    }));
  });

  it('inclui os serviços básicos do novo equipamento durante uma substituição RMA', async () => {
    mocks.tx.contractItem.findMany.mockResolvedValueOnce([]);
    mocks.tx.productServiceLink.findMany.mockResolvedValue([
      { serviceId: 'required-app', kind: 'OBRIGATORIO' },
    ]);
    mocks.tx.product.findMany.mockResolvedValue([
      {
        id: 'required-app',
        code: 'KMS-0104',
        name: 'Vigilância Colaborativa',
        isHardware: false,
        licensePrices: [{ termMonths: 24, amount: 39, validFrom: new Date('2026-01-01'), validTo: null }],
      },
    ]);

    const result = await replaceKitEquipment(session, {
      consumerAccountId: accountId,
      oldItemId,
      replacement: { kind: 'catalog', productId, description: 'Roteador substituto', serialNumber: 'NEW-SN-3' },
    });

    expect(result.migratedServices).toContainEqual(
      expect.objectContaining({ productId: 'required-app', productCode: 'KMS-0104' }),
    );
    expect(mocks.tx.contractItem.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        productId: 'required-app',
        parentItemId: 'replacement-item',
        equipmentKitId: kitId,
      }),
    }));
  });
});
