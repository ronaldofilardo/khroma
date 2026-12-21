import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { CHARGE_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { cancelCharge } from './consumer-charge-lifecycle-service';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  harness.systemCalls = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('cancelCharge (Cancelamento)', () => {
  it('cancela cobrança em aberto e audita antes/depois', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      period: '2026-12',
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'CANCELADA' });

    const result = await cancelCharge(buildSession(), { chargeId: CHARGE_ID });

    expect(result.status).toBe('CANCELADA');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1', status: { in: ['EMITIDA', 'VENCIDA'] } },
      data: { status: 'CANCELADA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'CANCEL_CONSUMER_CHARGE',
        before: expect.objectContaining({ status: 'EMITIDA', period: '2026-12' }),
        after: expect.objectContaining({ status: 'CANCELADA' }),
      }),
    });
  });

  it('recusa cobrança inexistente na organização', async () => {
    harness.tx.charge.findFirst.mockResolvedValue(null);

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Cobrança não encontrada.',
    });
  });

  it('recusa cancelamento de cobrança quitada', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'PAGA',
      period: '2026-12',
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança já quitada: cancelamento indisponível.',
    });
  });

  it('recusa cancelamento repetido', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'CANCELADA',
      period: '2026-12',
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Cobrança já cancelada.',
    });
  });

  it('valida o identificador da cobrança', async () => {
    await expect(cancelCharge(buildSession(), { chargeId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para cancelamento.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(cancelCharge(buildSession('SUPORTE'), { chargeId: CHARGE_ID })).rejects
      .toMatchObject({
        code: 'FORBIDDEN',
        message: 'Ação não autorizada para o papel SUPORTE.',
      });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa cancelamento após envio de boleto pelo SUPORTE', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      period: '2026-12',
      boletoSentAt: FROZEN_NOW,
      integratorReportedPaidAt: null,
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('recusa cancelamento após pagamento informado pelo integrador', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      period: '2026-12',
      boletoSentAt: null,
      integratorReportedPaidAt: FROZEN_NOW,
    });

    await expect(cancelCharge(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });
});
