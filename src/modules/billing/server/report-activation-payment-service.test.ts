import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { reportActivationPayment } from './report-activation-payment-service';
import type { Session } from '@/server/session';

const CHARGE_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const BOLETO_ENVIADO = new Date('2026-11-20T10:00:00.000Z');

const integradorSession: Session = {
  sessionId: 'sess-1',
  userId: 'user-int-1',
  role: 'INTEGRADOR',
  scope: 'INTEGRADOR',
  organizationId: 'org-int-1',
  email: 'integrador@khroma.local',
  expiresAt: new Date(FROZEN_NOW.getTime() + 3600000),
};

const suporteSession: Session = {
  ...integradorSession,
  userId: 'user-sup-1',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  organizationId: 'org-sup-1',
  email: 'suporte@khroma.local',
};

function mockCharge(overrides: Record<string, unknown>): void {
  harness.tx.charge.findFirst.mockResolvedValue({
    id: CHARGE_ID,
    status: 'EMITIDA',
    organizationId: 'org-int-1',
    consumerAccountId: 'acc-1',
    boletoSentAt: BOLETO_ENVIADO,
    integratorReportedPaidAt: null,
    confirmedBy: null,
    ...overrides,
  });
}

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('reportActivationPayment (Etapa 3 — pagamento informado)', () => {
  it('rejeita chamada fora do integrador dono da conta', async () => {
    await expect(
      reportActivationPayment(suporteSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrowError(/Ação não autorizada|Operação exclusiva do Integrador/);
    expect(harness.permissions).toEqual([]);
  });

  it('valida o identificador da cobrança', async () => {
    await expect(reportActivationPayment(integradorSession, { chargeId: 'x' })).rejects.toThrowError(
      /Dados inválidos para informar pagamento/,
    );
    expect(harness.permissions).toEqual([]);
  });

  it('rejeita relato antes do envio do boleto pelo SUPORTE', async () => {
    mockCharge({ boletoSentAt: null });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      reportActivationPayment(integradorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrowError(/Aguardando o envio do boleto pelo SUPORTE/);
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('rejeita segundo relato para a mesma cobrança', async () => {
    mockCharge({ integratorReportedPaidAt: new Date('2026-11-21T09:00:00.000Z') });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      reportActivationPayment(integradorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrowError(/Pagamento já informado: aguarde a confirmação do SUPORTE/);
  });

  it('rejeita relato em cobrança que não é a 1ª licença', async () => {
    mockCharge({});
    harness.tx.charge.count.mockResolvedValue(1);

    await expect(
      reportActivationPayment(integradorSession, { chargeId: CHARGE_ID }),
    ).rejects.toThrowError(/Esta cobrança não é a 1ª licença da conta/);
  });

  it('registra o relato sem quitar nem ativar a cobrança', async () => {
    mockCharge({});
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'EMITIDA' });
    harness.tx.auditLog.create.mockResolvedValue({});

    const result = await reportActivationPayment(integradorSession, { chargeId: CHARGE_ID });

    expect(result.chargeId).toBe(CHARGE_ID);
    expect(result.reportedAt).toEqual(FROZEN_NOW);
    expect(harness.permissions).toContain('billing:manage');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-int-1' },
      data: { integratorReportedPaidAt: FROZEN_NOW },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REPORT_ACTIVATION_PAYMENT' }),
    });
  });
});
