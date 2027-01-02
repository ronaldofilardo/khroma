import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, ACCOUNT_ID, CHARGE_ID, REPORT_ID, paymentReceived } from './billing-test-data';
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

describe('applyAsaasEvent (Webhook) (parte 1)', () => {
  it('processa pagamento de cobrança em aberto e registra a taxa', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [{ type: 'FEE' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.operationalFeeEntry.createMany.mockResolvedValue({ count: 1 });
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: CHARGE_ID, organizationId: 'org-1' },
      data: { status: 'PAGA', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.operationalFeeEntry.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ kind: 'APURADA', amount: 2, chargeId: CHARGE_ID })],
      skipDuplicates: true,
    });
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'PROCESSED' }),
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        actorId: null,
        after: expect.objectContaining({ feeRegistered: true, releasedBlocks: 0 }),
      }),
    });
  });

  it('ignora pagamento repetido de cobrança já quitada', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [{ type: 'FEE' }],
    });

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('IGNORED');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
    expect(harness.tx.asaasEvent.update).toHaveBeenCalledWith({
      where: { id: 'event-1' },
      data: expect.objectContaining({ outcome: 'IGNORED' }),
    });
  });

  it('descarta evento duplicado pelo identificador', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 0 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSED' });

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('DUPLICATE');
    expect(harness.tx.charge.findUnique).not.toHaveBeenCalled();
    expect(harness.tx.asaasEvent.update).not.toHaveBeenCalled();
  });

  it('quita relatório de fechamento correspondente', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'org-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1', status: 'AGUARDANDO_PAGAMENTO' },
      data: { status: 'QUITADO', paidAt: FROZEN_NOW },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'QUIT_CLOSING_REPORT' }),
    });
  });

  it('responde NOT_FOUND quando a cobrança não existe', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue(null);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('NOT_FOUND');
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });
});
