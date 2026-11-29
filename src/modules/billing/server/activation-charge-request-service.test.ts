import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, FROZEN_NOW, buildSession, faturableAccount } from './billing-test-data';
import { requestActivationCharge } from './activation-charge-request-service';
import type { TenantTransaction } from '@/server/tenant-transaction';

function tx(): TenantTransaction {
  return harness.tx as unknown as TenantTransaction;
}

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('requestActivationCharge (Etapa 1 — solicitação da 1ª licença)', () => {
  it('cria a 1ª cobrança cheia sem boleto quando a conta não tem cobranças', async () => {
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.organization.findUnique.mockResolvedValue(null);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-nova' });
    harness.tx.auditLog.create.mockResolvedValue({});

    const charge = await requestActivationCharge(
      tx(),
      buildSession(),
      ACCOUNT_ID,
      new Date(FROZEN_NOW),
    );

    expect(charge).toEqual({ id: 'charge-nova' });
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          consumerAccountId: ACCOUNT_ID,
          period: '2026-11',
          status: 'EMITIDA',
          channel: 'OWN',
        }),
      }),
    );
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'GENERATE_CONSUMER_CHARGE',
        after: expect.objectContaining({ sequence: 1, source: 'SOLICITACAO_ATIVACAO' }),
      }),
    });
  });

  it('não cria cobrança quando a conta já tem ciclo em curso', async () => {
    harness.tx.charge.count.mockResolvedValue(1);

    const charge = await requestActivationCharge(
      tx(),
      buildSession(),
      ACCOUNT_ID,
      new Date(FROZEN_NOW),
    );

    expect(charge).toBeNull();
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
    expect(harness.tx.consumerAccount.findFirst).not.toHaveBeenCalled();
  });

  it('considera cobranças canceladas como conta sem ciclo (nova solicitação)', async () => {
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.consumerAccount.findFirst.mockResolvedValue(faturableAccount);
    harness.tx.organization.findUnique.mockResolvedValue(null);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-reposta' });
    harness.tx.auditLog.create.mockResolvedValue({});

    const charge = await requestActivationCharge(
      tx(),
      buildSession(),
      ACCOUNT_ID,
      new Date(FROZEN_NOW),
    );

    expect(charge).toEqual({ id: 'charge-reposta' });
    expect(harness.tx.charge.count).toHaveBeenCalledWith({
      where: {
        consumerAccountId: ACCOUNT_ID,
        deletedAt: null,
        status: { not: 'CANCELADA' },
      },
    });
  });
});
