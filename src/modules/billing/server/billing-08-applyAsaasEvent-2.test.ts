import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, paymentReceived, FROZEN_NOW } from './billing-test-data';
import { applyAsaasEvent } from './asaas-webhook-service';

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

describe('applyAsaasEvent (Webhook) (parte 2)', () => {
  it('estorna pagamento com devolução da taxa apurada', async () => {
    const paymentDeleted = {
      id: 'evt-200001',
      event: 'PAYMENT_DELETED',
      payment: { id: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-2', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [{ type: 'FEE' }],
      feeEntries: [{ kind: 'APURADA' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'ESTORNADA' });
    harness.tx.operationalFeeEntry.createMany.mockResolvedValue({ count: 1 });

    const result = await applyAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1', status: 'PAGA' },
      data: { status: 'ESTORNADA', paidAt: null },
    });
    expect(harness.tx.operationalFeeEntry.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ kind: 'ESTORNO', amount: -2 })],
      skipDuplicates: true,
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REFUND_CHARGE' }),
    });
  });

  it('ignora estorno de cobrança não quitada', async () => {
    const paymentDeleted = {
      id: 'evt-200002',
      event: 'PAYMENT_DELETED',
      payment: { id: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-2', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
      feeEntries: [],
    });

    const result = await applyAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('IGNORED');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('marca o evento como erro quando a aplicação falha', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
    });
    harness.tx.charge.update.mockRejectedValue(new Error('banco indisponível'));

    await expect(applyAsaasEvent(paymentReceived)).rejects.toThrow('banco indisponível');
    expect(harness.tx.asaasEvent.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { eventId: 'evt-100001' },
        update: expect.objectContaining({ outcome: 'ERROR' }),
      }),
    );
  });

  it('valida o payload do webhook', async () => {
    await expect(
      applyAsaasEvent({ id: 'evt-1', event: 'OUTRO_TIPO', payment: { id: 'x' } }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Payload de webhook inválido.',
    });
    expect(harness.systemCalls).toBe(0);
  });
});
