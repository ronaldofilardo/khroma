import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, ACCOUNT_ID, CHARGE_ID, paymentReceived } from './billing-test-data';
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

describe('applyAsaasEvent (porta de ativação da 1ª licença)', () => {
  it('quita a 1ª licença sem ativar: a liberação fica para o SUPORTE (P2)', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [{ type: 'SERVICO' }],
    });
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
    expect(harness.tx.charge.count).toHaveBeenCalledWith({
      where: {
        consumerAccountId: ACCOUNT_ID,
        id: { not: CHARGE_ID },
        channel: { not: 'INTEGRADOR_ASAAS' },
        status: { in: ['EMITIDA', 'VENCIDA'] },
        deletedAt: null,
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ activatedItems: 0 }),
      }),
    });
  });

  it('nunca ativa itens AGUARDANDO_PAGAMENTO pelo webhook mesmo em ciclos seguintes (Opção A)', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-1', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      split: 'UNICO',
      items: [{ type: 'SERVICO' }],
    });
    harness.tx.charge.count.mockResolvedValue(0);
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ activatedItems: 0 }),
      }),
    });
  });
});
