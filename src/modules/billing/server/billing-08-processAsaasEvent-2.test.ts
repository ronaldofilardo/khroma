import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, paymentReceived, FROZEN_NOW } from './billing-test-data';
import { processAsaasEvent } from './asaas-webhook-service';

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

describe('processAsaasEvent (Webhook) (parte 2)', () => {
  it('estorna pagamento com devolução da taxa apurada', async () => {
    const paymentDeleted = {
      eventId: 'evt-200001',
      type: 'PAYMENT_DELETED',
      payment: { charge: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-2' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [{ type: 'FEE' }],
      feeEntries: [{ kind: 'APURADA' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'ESTORNADA' });
    harness.tx.operationalFeeEntry.create.mockResolvedValue({});

    const result = await processAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'ESTORNADA', paidAt: null },
    });
    expect(harness.tx.operationalFeeEntry.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: 'ESTORNO', amount: -2 }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REFUND_CHARGE' }),
    });
  });

  it('ignora estorno de cobrança não quitada', async () => {
    const paymentDeleted = {
      eventId: 'evt-200002',
      type: 'PAYMENT_DELETED',
      payment: { charge: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-2' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
      feeEntries: [],
    });

    const result = await processAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('IGNORED');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('marca o evento como erro quando a aplicação falha', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [],
    });
    harness.tx.charge.update.mockRejectedValue(new Error('banco indisponível'));

    await expect(processAsaasEvent(paymentReceived)).rejects.toThrow('banco indisponível');
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'ERROR' }),
    });
  });

  it('valida o payload do webhook', async () => {
    await expect(
      processAsaasEvent({ eventId: 'evt-1', type: 'OUTRO_TIPO', payment: { charge: 'x' } }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Payload de webhook inválido.',
    });
    expect(harness.systemCalls).toBe(0);
  });
});
