import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { ACCOUNT_ID, buildSession } from './contracts-service-test-data';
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

describe('setAssetStatus (solicitação da 1ª licença)', () => {
  it('ao ligar o ativo em conta sem cobrança, cria a 1ª cobrança como solicitação', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce(desligadoAsset);
    harness.tx.contractItem.update.mockResolvedValue({
      id: desligadoAsset.id,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce(faturableAccount());
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-1' });
    harness.tx.organization.findUnique.mockResolvedValue(null);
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
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          consumerAccountId: ACCOUNT_ID,
          status: 'EMITIDA',
          period: '2026-11',
        }),
      }),
    );
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'ENABLE_CONTRACT_ASSET',
        after: expect.objectContaining({ activationChargeId: 'charge-1' }),
      }),
    });
  });

  it('não cria nova solicitação quando a conta já tem cobrança em curso', async () => {
    harness.tx.contractItem.findFirst.mockResolvedValueOnce(desligadoAsset);
    harness.tx.contractItem.update.mockResolvedValue({
      id: desligadoAsset.id,
      status: 'LIGADO',
      activationStatus: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await setAssetStatus(buildSession(), {
      itemId: desligadoAsset.id,
      status: 'LIGADO',
    });

    expect(result.activationChargeId).toBeNull();
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
    expect(harness.tx.consumerAccount.findFirst).not.toHaveBeenCalled();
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
});
