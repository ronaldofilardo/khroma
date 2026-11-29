import { beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW } from './billing-test-data';
import { sendActivationBoleto } from './send-activation-boleto-service';
import type { Session } from '@/server/session';

const CHARGE_ID = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';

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
    status: 'EMITIDA',
    dueDate: new Date('2026-11-22T23:59:59.999Z'),
    organizationId: 'org-int-1',
    consumerAccountId: 'acc-1',
    boletoSentAt: null,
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

describe('sendActivationBoleto (Etapa 2 — envio do boleto)', () => {
  it('rejeita chamada fora do SUPORTE', async () => {
    await expect(
      sendActivationBoleto(integradorSession, {
        chargeId: CHARGE_ID,
        dueDate: '2026-11-30',
      }),
    ).rejects.toThrowError(/Ação não autorizada|Acesso exclusivo do SUPORTE/);
    expect(harness.permissions).toEqual([]);
  });

  it('valida o formato do vencimento', async () => {
    await expect(
      sendActivationBoleto(suporteSession, { chargeId: CHARGE_ID, dueDate: '30/11/2026' }),
    ).rejects.toThrowError(/Dados inválidos para envio de boleto/);
    expect(harness.permissions).toEqual([]);
  });

  it('rejeita vencimento anterior a hoje', async () => {
    await expect(
      sendActivationBoleto(suporteSession, { chargeId: CHARGE_ID, dueDate: '2026-11-21' }),
    ).rejects.toThrowError(/Vencimento não pode ser anterior a hoje/);
    expect(harness.tx.charge.findFirst).not.toHaveBeenCalled();
  });

  it('rejeita cobrança inexistente', async () => {
    harness.tx.charge.findFirst.mockResolvedValue(null);

    await expect(
      sendActivationBoleto(suporteSession, { chargeId: CHARGE_ID, dueDate: '2026-11-30' }),
    ).rejects.toThrowError(/Cobrança não encontrada/);
  });

  it('rejeita reenvio de boleto já enviado', async () => {
    mockCharge({ boletoSentAt: new Date('2026-11-21T10:00:00.000Z') });
    harness.tx.charge.count.mockResolvedValue(0);

    await expect(
      sendActivationBoleto(suporteSession, { chargeId: CHARGE_ID, dueDate: '2026-11-30' }),
    ).rejects.toThrowError(/Boleto já enviado para esta cobrança/);
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('rejeita cobrança que não é a 1ª licença', async () => {
    mockCharge({});
    harness.tx.charge.count.mockResolvedValue(2);

    await expect(
      sendActivationBoleto(suporteSession, { chargeId: CHARGE_ID, dueDate: '2026-11-30' }),
    ).rejects.toThrowError(/Cobrança fora da etapa de solicitação da 1ª licença/);
  });

  it('registra o envio com vencimento definido agora e audita', async () => {
    mockCharge({});
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID });

    const result = await sendActivationBoleto(suporteSession, {
      chargeId: CHARGE_ID,
      dueDate: '2026-11-30',
      reference: 'Nosso número 12345',
    });

    expect(result.chargeId).toBe(CHARGE_ID);
    expect(result.boletoReference).toBe('Nosso número 12345');
    expect(result.dueDate.toISOString()).toBe('2026-11-30T23:59:59.999Z');
    expect(harness.permissions).toContain('billing:activation:send-boleto');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-int-1' },
      data: {
        boletoSentAt: FROZEN_NOW,
        boletoReference: 'Nosso número 12345',
        dueDate: new Date('2026-11-30T23:59:59.999Z'),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'SEND_ACTIVATION_BOLETO' }),
    });
  });
});
