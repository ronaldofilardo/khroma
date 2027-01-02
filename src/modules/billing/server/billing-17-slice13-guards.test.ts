import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, FROZEN_NOW, buildSession } from './billing-test-data';
import { applyConsumerChargePayment } from './asaas-payment-unlock';
import { emitConsumerCharge } from './consumer-charge-emission-service';
import { markOwnChargePaid } from './consumer-charge-mark-paid-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  activateServicesForCharge: vi.fn(async () => ({
    activatedCount: 1, activatedIds: ['item-1'], pendingLocationCount: 0, pendingLocationIds: [],
  })),
  confirmComodatoInstallmentsForChargeInTx: vi.fn(async () => undefined),
  lockConsumerAccount: vi.fn(async () => undefined),
}));

vi.mock('./service-activation-service', () => ({ activateServicesForCharge: mocks.activateServicesForCharge }));
vi.mock('./activation-comodato-sync', () => ({ confirmComodatoInstallmentsForChargeInTx: mocks.confirmComodatoInstallmentsForChargeInTx }));
vi.mock('@/modules/contracts/server/consumer-crm-service', () => ({ lockConsumerAccount: mocks.lockConsumerAccount }));

beforeEach(() => {
  harness.tx = harness.createTx();
  mocks.activateServicesForCharge.mockClear();
  mocks.confirmComodatoInstallmentsForChargeInTx.mockClear();
  mocks.lockConsumerAccount.mockClear();
});

describe('Slice 1.3 — correções críticas do motor financeiro', () => {
  it('applyConsumerChargePayment usa createMany(skipDuplicates) e ativa 1ª licença via GATEWAY', async () => {
    harness.tx.charge.update.mockResolvedValue({});
    harness.tx.operationalFeeEntry.createMany.mockResolvedValue({ count: 0 });
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);
    harness.tx.auditLog.create.mockResolvedValue({});

    await applyConsumerChargePayment(
      harness.tx as unknown as TenantTransaction,
      { id: CHARGE_ID, organizationId: 'org-1', consumerAccountId: ACCOUNT_ID, status: 'EMITIDA', split: 'UNICO', items: [{ type: 'FEE' }] },
      FROZEN_NOW,
    );

    expect(harness.tx.operationalFeeEntry.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ chargeId: CHARGE_ID, kind: 'APURADA' })],
      skipDuplicates: true,
    });
    expect(harness.tx.operationalFeeEntry.create).not.toHaveBeenCalled();
    expect(mocks.activateServicesForCharge).toHaveBeenCalledWith(
      expect.anything(), expect.objectContaining({ id: CHARGE_ID }), 'GATEWAY', 'Quitação automática via webhook Asaas.', null, undefined,
    );
    expect(mocks.confirmComodatoInstallmentsForChargeInTx).toHaveBeenCalledTimes(1);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ after: expect.objectContaining({ activatedItems: 1 }) }),
    });
  });

  it('emitConsumerCharge bloqueia TOCTOU sob lockConsumerAccount quando já há cobrança ativa', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({ id: 'existing-charge' });

    await expect(
      emitConsumerCharge(harness.tx as unknown as TenantTransaction, {
        session: buildSession(),
        account: { id: ACCOUNT_ID, dueDay: 10, monthlyTotal: 100, items: [], prices: [] },
        period: '2026-12', sequence: 1, firstPaymentAt: null, now: FROZEN_NOW, source: 'PAINEL_FINANCEIRO',
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    expect(mocks.lockConsumerAccount).toHaveBeenCalledWith(expect.anything(), ACCOUNT_ID);
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
  });

  it('markOwnChargePaid rejeita corrida quando updateMany não atualiza linha (cancelada concorrente)', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID, status: 'EMITIDA', channel: 'OWN', consumerAccountId: ACCOUNT_ID, period: '2026-12',
    });
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.charge.updateMany.mockResolvedValue({ count: 0 });

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT', message: 'Cobrança não está mais em aberto.',
    });
  });
});
