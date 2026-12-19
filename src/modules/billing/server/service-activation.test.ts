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
  it('ativa itens ligados vinculados ao ChargeItem da cobranca paga', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'item-1' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-1', serialNumber: 'SN-001', latitude: -23.55052, longitude: -46.63331 },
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
    expect(harness.tx.contractItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: { in: ['item-1'] },
          status: 'LIGADO',
          activationStatus: { in: ['AGUARDANDO_PAGAMENTO', 'AGUARDANDO_LOCALIZACAO'] },
        }),
      }),
    );
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: 'SN-001', assignedOrgId: 'org-1' },
      data: { activationStatus: 'ATIVO' },
    });
  });

  it('ativa nova licenca vinculada a cobranca seguinte (P5)', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'item-2' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-2', serialNumber: null, latitude: -23.55052, longitude: -46.63331 },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-2', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'GATEWAY',
    );

    expect(result.activatedCount).toBe(1);
    expect(result.activatedIds).toEqual(['item-2']);
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('nao ativa itens quando a cobranca nao possui ChargeItem SERVICO vinculado', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([]);

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'charge-1', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
    );

    expect(result.activatedCount).toBe(0);
    expect(result.activatedIds).toEqual([]);
    expect(harness.tx.contractItem.findMany).not.toHaveBeenCalled();
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
  });
});
