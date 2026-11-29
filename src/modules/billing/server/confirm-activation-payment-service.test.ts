import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { confirmActivationPayment } from './confirm-activation-payment-service';
import type { Session } from '@/server/session';

const CHARGE_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const BOLETO_ENVIADO = new Date('2026-11-20T10:00:00.000Z');
const PAGO_INFORMADO = new Date('2026-11-21T10:00:00.000Z');

const suporteSession: Session = {
  sessionId: 'sess-1',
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

function mockCharge(overrides: Record<string, unknown>): void {
  harness.tx.charge.findFirst.mockResolvedValue({
    id: CHARGE_ID,
    organizationId: 'org-int-1',
    consumerAccountId: 'acc-1',
    ...overrides,
  });
}

beforeEach(() => {
  harness.tx = harness.createTx();
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('confirmActivationPayment', () => {
  it('rejeita chamada por integrador com ForbiddenError', async () => {
    await expect(
      confirmActivationPayment(integradorSession, {
        chargeId: CHARGE_ID,
        reason: 'Pagamento comprovado em mãos',
      }),
    ).rejects.toThrowError(/Ação não autorizada|Acesso exclusivo do SUPORTE/);
  });

  it('rejeita motivo com menos de 10 caracteres', async () => {
    await expect(
      confirmActivationPayment(suporteSession, { chargeId: CHARGE_ID, reason: 'Curto' }),
    ).rejects.toThrowError(/Dados inválidos para confirmação de ativação/);
  });

  it('rejeita cobrança aberta sem pagamento informado pelo integrador', async () => {
    mockCharge({
      status: 'EMITIDA',
      boletoSentAt: BOLETO_ENVIADO,
      integratorReportedPaidAt: null,
      confirmedBy: null,
    });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      confirmActivationPayment(suporteSession, {
        chargeId: CHARGE_ID,
        reason: 'Boleto compensado com comprovante bancário',
      }),
    ).rejects.toThrowError(/Aguardando o integrador informar o pagamento/);
  });

  it('rejeita cobrança aberta cujo boleto o SUPORTE ainda não enviou', async () => {
    mockCharge({
      status: 'EMITIDA',
      boletoSentAt: null,
      integratorReportedPaidAt: null,
      confirmedBy: null,
    });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      confirmActivationPayment(suporteSession, {
        chargeId: CHARGE_ID,
        reason: 'Pagamento recebido em mãos pelo suporte',
      }),
    ).rejects.toThrowError(/Aguardando o envio do boleto pelo SUPORTE/);
  });

  it('rejeita cobrança já confirmada', async () => {
    mockCharge({
      status: 'PAGA',
      boletoSentAt: BOLETO_ENVIADO,
      integratorReportedPaidAt: PAGO_INFORMADO,
      confirmedBy: 'SUPORTE_MANUAL',
    });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      confirmActivationPayment(suporteSession, {
        chargeId: CHARGE_ID,
        reason: 'Boleto compensado com comprovante bancário',
      }),
    ).rejects.toThrowError(/Ativação já confirmada para esta cobrança/);
  });
});
