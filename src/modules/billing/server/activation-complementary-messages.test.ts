import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { confirmActivationPayment } from './confirm-activation-payment-service';
import { reportActivationPayment } from './report-activation-payment-service';

const CHARGE_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

const suporteSession: Session = {
  sessionId: 'sess-sup',
  userId: 'user-sup-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup-1',
  email: 'suporte@khroma.local',
  expiresAt: new Date(FROZEN_NOW.getTime() + 3600000),
};

const integradorSession: Session = {
  ...suporteSession,
  userId: 'user-int-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  organizationId: 'org-int-1',
};

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('mensagens de bloqueio em cobrança complementar (split=SERVICO) e lock FOR UPDATE', () => {
  it('confirmActivationPayment aponta falta de boleto enviado mesmo com priorPaidChargesCount > 0', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-int-1',
      consumerAccountId: 'acc-1',
      status: 'EMITIDA',
      split: 'SERVICO',
      boletoSentAt: null,
      integratorReportedPaidAt: null,
      confirmedBy: null,
    });
    harness.tx.charge.count.mockResolvedValue(1);

    await expect(
      confirmActivationPayment(suporteSession, {
        chargeId: CHARGE_ID,
        reason: 'Boleto compensado com comprovante bancário',
      }),
    ).rejects.toThrowError(/Aguardando o envio do boleto pelo SUPORTE/);
    expect(harness.tx.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('reportActivationPayment aponta falta de boleto enviado mesmo com priorPaidChargesCount > 0', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-int-1',
      consumerAccountId: 'acc-1',
      status: 'EMITIDA',
      split: 'SERVICO',
      boletoSentAt: null,
      integratorReportedPaidAt: null,
      confirmedBy: null,
    });
    harness.tx.charge.count.mockResolvedValue(1);

    await expect(
      reportActivationPayment(integradorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrowError(/Aguardando o envio do boleto pelo SUPORTE/);
    expect(harness.tx.$queryRaw).toHaveBeenCalledTimes(1);
  });
});
