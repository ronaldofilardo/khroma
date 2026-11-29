import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { activateServicesForCharge } from './service-activation-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('service-activation-service', () => {
  it('ativa itens pendentes e equipamento na 1a cobranca', async () => {
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.update.mockResolvedValue({});
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-1', serialNumber: 'SN-001' },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-1', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'GATEWAY',
      null,
      null,
    );

    expect(result.activatedCount).toBe(1);
    expect(result.activatedIds).toEqual(['item-1']);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith({
      where: { id: 'item-1', organizationId: 'org-1' },
      data: {
        activationStatus: 'ATIVO',
        paymentConfirmedAt: FROZEN_NOW,
        enabledAt: FROZEN_NOW,
        confirmedBy: 'GATEWAY',
        confirmationReason: null,
      },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-001' },
      data: { activationStatus: 'ATIVO' },
    });
  });

  it('ativa nova licença pendente de conta já quitada na cobrança seguinte (P5)', async () => {
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.contractItem.findMany.mockResolvedValue([{ id: 'item-2', serialNumber: null }]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-2', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'GATEWAY',
    );

    expect(result.activatedCount).toBe(1);
    expect(result.activatedIds).toEqual(['item-2']);
    // O confirmedBy da cobrança pertence ao chamador: ciclos seguintes não são ativação.
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('não toca em item quando não há pendência de ativação', async () => {
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.contractItem.findMany.mockResolvedValue([]);

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-1', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
    );

    expect(result.activatedCount).toBe(0);
    expect(result.activatedIds).toEqual([]);
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
  });
});
