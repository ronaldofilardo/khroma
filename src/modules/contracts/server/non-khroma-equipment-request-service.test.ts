import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { ACCOUNT_ID, buildSession } from './contracts-service-test-data';
import { FROZEN_NOW } from './contract-item-status-test-data';
import { requestNonKhromaEquipment } from './non-khroma-equipment-request-service';

const SRV_1 = '11111111-1111-4111-8111-111111111111';
const SRV_2 = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  resetContractsHarness();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('requestNonKhromaEquipment (armazenado no cliente, fora de products)', () => {
  it('cria equipamento Nao Khroma direto no cliente sem inserir na tabela products', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce({ id: ACCOUNT_ID, name: 'TKCF' });
    harness.tx.product.findMany.mockResolvedValueOnce([
      { id: SRV_1, code: 'KMS-0105', name: 'Botão S.O.S.' },
      { id: SRV_2, code: 'KMS-0107', name: 'Biometria Facial' },
    ]);
    harness.tx.contractItem.create
      .mockResolvedValueOnce({ id: 'host-1', serialNumber: 'SN-LV023' })
      .mockResolvedValueOnce({ id: 'child-1' })
      .mockResolvedValueOnce({ id: 'child-2' });

    const result = await requestNonKhromaEquipment(buildSession(), {
      consumerAccountId: ACCOUNT_ID,
      name: 'LV023',
      manufacturer: 'LuxVision',
      serialNumber: 'SN-LV023',
      installationLocation: 'Portaria',
      serviceIds: [SRV_1, SRV_2],
      technicalRequirementConfirmed: true,
    });

    expect(result.serviceCount).toBe(2);
    expect(result.equipmentName).toBe('LV023 (LuxVision)');
    expect(harness.tx.product.create).not.toHaveBeenCalled();
    expect(harness.tx.contractItem.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: expect.objectContaining({
          productId: null,
          isThirdPartyHardware: true,
          thirdPartyName: 'LV023',
          thirdPartyManufacturer: 'LuxVision',
          status: 'LIGADO',
          activationStatus: 'ATIVO',
        }),
      }),
    );
    expect(harness.tx.contractItem.create).toHaveBeenCalledTimes(3);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'CREATE_NON_KHROMA_EQUIPMENT',
          entityType: 'ContractItem',
        }),
      }),
    );
  });

  it('recusa cadastro sem confirmacao tecnica ou sem numero de serie', async () => {
    await expect(
      requestNonKhromaEquipment(buildSession(), {
        consumerAccountId: ACCOUNT_ID,
        name: 'LV023',
        manufacturer: 'LuxVision',
        serialNumber: 'SN-LV023',
        installationLocation: 'Portaria',
        serviceIds: [SRV_1],
        technicalRequirementConfirmed: false,
      }),
    ).rejects.toThrow('Dados inválidos');

    await expect(
      requestNonKhromaEquipment(buildSession(), {
        consumerAccountId: ACCOUNT_ID,
        name: 'LV023',
        manufacturer: 'LuxVision',
        serialNumber: '',
        installationLocation: 'Portaria',
        serviceIds: [SRV_1],
        technicalRequirementConfirmed: true,
      }),
    ).rejects.toThrow('Dados inválidos');

    expect(harness.tx.product.create).not.toHaveBeenCalled();
  });
});
