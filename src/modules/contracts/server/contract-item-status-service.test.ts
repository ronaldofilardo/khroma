import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { buildSession } from './contracts-service-test-data';
import {
  FROZEN_NOW,
  desligadoAsset,
  faturableAccount,
} from './contract-item-status-test-data';
import { setAssetStatus } from './contract-item-status-service';

beforeEach(() => {
  resetContractsHarness();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('setAssetStatus (ligar/desligar)', () => {
  it('ao ligar o ativo, marca AGUARDANDO_PAGAMENTO e gera a cobrança de ativação na mesma transação', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce(desligadoAsset);
    harness.tx.contractItem.update.mockResolvedValue({
      id: desligadoAsset.id,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce(faturableAccount());
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.organization.findUnique.mockResolvedValue({ paymentFlow: 'DIRETO', managerId: 'mgr-1' });
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-1' });
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await setAssetStatus(buildSession(), {
      itemId: desligadoAsset.id,
      status: 'LIGADO',
    });

    expect(result.activationChargeId).toBe('charge-1');
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'LIGADO',
          activationStatus: 'AGUARDANDO_PAGAMENTO',
        }),
      }),
    );
    expect(harness.tx.charge.create).toHaveBeenCalledTimes(1);
  });

  it('ao desligar, o item sai da ativação e nenhuma cobrança é criada', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({
      ...desligadoAsset,
      status: 'LIGADO',
      activationStatus: 'ATIVO',
    });
    harness.tx.contractItem.update.mockResolvedValue({
      id: desligadoAsset.id,
      status: 'DESLIGADO',
      activationStatus: 'DESATIVADO',
    });
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await setAssetStatus(buildSession(), {
      itemId: desligadoAsset.id,
      status: 'DESLIGADO',
    });

    expect(result.activationChargeId).toBeNull();
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'DESLIGADO',
          activationStatus: 'DESATIVADO',
        }),
      }),
    );
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
  });

  it('bloqueia ativação de equipamento Khroma sem número de série (aguardando remessa)', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({
      ...desligadoAsset,
      serialNumber: null,
      product: { ...desligadoAsset.product, isHardware: true, active: true },
    });

    await expect(
      setAssetStatus(buildSession(), {
        itemId: desligadoAsset.id,
        status: 'LIGADO',
      }),
    ).rejects.toThrow('aguardando remessa');

    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
  });

  it('não desativa EquipmentInventory do equipamento pai ao desligar apenas um serviço filho', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce({
      ...desligadoAsset,
      parentItemId: 'cam-1',
      serialNumber: null,
      status: 'LIGADO',
      activationStatus: 'ATIVO',
      parentItem: { serialNumber: 'SN-CAM-1' },
    });
    harness.tx.contractItem.update.mockResolvedValue({
      id: desligadoAsset.id, status: 'DESLIGADO', activationStatus: 'DESATIVADO',
    });
    harness.tx.auditLog.create.mockResolvedValue({});

    await setAssetStatus(buildSession(), { itemId: desligadoAsset.id, status: 'DESLIGADO' });

    expect(harness.tx.equipmentInventory.updateMany).not.toHaveBeenCalled();
  });
});
