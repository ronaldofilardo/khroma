import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness, resetContractsHarness } from './contracts-service-test-harness';
import { ACCOUNT_ID, buildSession } from './contracts-service-test-data';
import { FROZEN_NOW } from './contract-item-status-test-data';
import { enableAllAccountAssets } from './contract-item-bulk-enable-service';

const PRICES = [{ validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount: 50 }];

function buildRow(overrides: Record<string, unknown>) {
  return {
    id: 'item-1',
    productId: 'prod-1',
    description: 'Item de teste',
    status: 'DESLIGADO',
    activationStatus: 'DESATIVADO',
    parentItemId: null,
    equipmentKitId: null,
    replacedByItemId: null,
    serialNumber: 'SN-100',
    product: { id: 'prod-1', code: 'HW-1', isHardware: true, active: true, deletedAt: null, licensePrices: PRICES },
    ...overrides,
  };
}

beforeEach(() => {
  resetContractsHarness();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('enableAllAccountAssets', () => {
  it('ativa hardware e servico de kit na ordem correta e registra auditoria para cada item', async () => {
    harness.tx.consumerAccount.findFirst
      .mockResolvedValueOnce({ id: ACCOUNT_ID })
      .mockResolvedValueOnce({
        id: ACCOUNT_ID,
        dueDay: 20,
        items: [
          buildRow({ id: 'hw-1', status: 'LIGADO', equipmentKitId: 'kit-1', serialNumber: 'SN-001' }),
          buildRow({
            id: 'srv-kit',
            status: 'LIGADO',
            equipmentKitId: 'kit-1',
            serialNumber: null,
            product: { id: 'p-srv', code: 'SRV-1', isHardware: false, active: true, deletedAt: null, licensePrices: PRICES },
          }),
        ],
      });
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.organization.findUnique.mockResolvedValue({ paymentFlow: 'DIRETO', managerId: 'mgr-1' });
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-bulk-1' });
    harness.tx.contractItem.findMany.mockResolvedValueOnce([
      buildRow({
        id: 'srv-kit',
        equipmentKitId: 'kit-1',
        serialNumber: null,
        product: { id: 'p-srv', code: 'SRV-1', isHardware: false, active: true, deletedAt: null, licensePrices: PRICES },
      }),
      buildRow({ id: 'hw-1', equipmentKitId: 'kit-1', serialNumber: 'SN-001' }),
      buildRow({ id: 'hw-no-sn', serialNumber: null }),
    ]);

    const result = await enableAllAccountAssets(buildSession(), { consumerAccountId: ACCOUNT_ID });

    expect(result).toEqual({ enabledCount: 2, skippedCount: 1, activationChargeId: 'charge-bulk-1' });
    expect(harness.tx.contractItem.update).toHaveBeenCalledTimes(2);
    expect(harness.tx.contractItem.update.mock.calls[0]?.[0]).toMatchObject({ where: { id: 'hw-1' } });
    expect(harness.tx.contractItem.update.mock.calls[1]?.[0]).toMatchObject({ where: { id: 'srv-kit' } });
    expect(harness.tx.auditLog.create).toHaveBeenCalledTimes(3);
  });

  it('rejeita quando a conta nao pertence a organizacao da sessao (anti-IDOR)', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce(null);

    await expect(
      enableAllAccountAssets(buildSession(), { consumerAccountId: ACCOUNT_ID }),
    ).rejects.toThrow('Conta de consumidor não encontrada.');

    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
  });

  it('lanca ValidationError quando nenhuma licenca esta elegivel para ativacao', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValueOnce({ id: ACCOUNT_ID });
    harness.tx.contractItem.findMany.mockResolvedValueOnce([
      buildRow({ id: 'hw-no-sn', serialNumber: null }),
      buildRow({ id: 'hw-blocked', activationStatus: 'BLOQUEADO' }),
    ]);

    await expect(
      enableAllAccountAssets(buildSession(), { consumerAccountId: ACCOUNT_ID }),
    ).rejects.toThrow('Nenhuma licença elegível');

    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
  });
});
