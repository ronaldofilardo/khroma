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

describe('service-activation-service — trava de geolocalização', () => {
  it('retém equipamento sem GPS em AGUARDANDO_LOCALIZACAO sem emitir Xeqmate', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'ci-no-gps' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'ci-no-gps', serialNumber: 'SN-1', equipmentKitId: null, activationStatus: 'AGUARDANDO_PAGAMENTO', latitude: null, longitude: null, installationPoint: null, parentItem: null },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'chg-1', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
      'Pagamento validado manualmente',
      'user-sup',
    );

    expect(result.activatedCount).toBe(0);
    expect(result.pendingLocationCount).toBe(1);
    expect(result.pendingLocationIds).toEqual(['ci-no-gps']);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ activationStatus: 'AGUARDANDO_LOCALIZACAO' }),
      }),
    );
    expect(harness.tx.equipmentInventory.updateMany).not.toHaveBeenCalled();
  });

  it('ativa equipamento sem GPS quando SUPORTE informa locationBypassReason', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'ci-bypass' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'ci-bypass', serialNumber: 'SN-2', equipmentKitId: null, activationStatus: 'AGUARDANDO_LOCALIZACAO', latitude: null, longitude: null, installationPoint: null, parentItem: null },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'chg-2', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
      'Liberação autorizada pelo SUPORTE',
      'user-sup',
      'Garagem subterrânea sem sinal de GPS',
    );

    expect(result.activatedCount).toBe(1);
    expect(result.pendingLocationCount).toBe(0);
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          activationStatus: 'ATIVO',
          locationBypassReason: 'Garagem subterrânea sem sinal de GPS',
        }),
      }),
    );
  });

  it('ativa equipamento em AGUARDANDO_LOCALIZACAO quando recebe âncora via installationPoint', async () => {
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'ci-anchored' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      {
        id: 'ci-anchored', serialNumber: 'SN-3', equipmentKitId: null, activationStatus: 'AGUARDANDO_LOCALIZACAO',
        latitude: null, longitude: null,
        installationPoint: { location: { latitude: -23.55052, longitude: -46.63331 } },
        parentItem: null,
      },
    ]);
    harness.tx.contractItem.update.mockResolvedValue({});
    harness.tx.equipmentInventory.updateMany.mockResolvedValue({});
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await activateServicesForCharge(
      harness.tx as unknown as TenantTransaction,
      { id: 'chg-3', organizationId: 'org-1', consumerAccountId: 'acc-1' },
      'SUPORTE_MANUAL',
      'Check-in concluído em campo',
      'user-sup',
    );

    expect(result.activatedCount).toBe(1);
    expect(result.activatedIds).toEqual(['ci-anchored']);
  });
});
