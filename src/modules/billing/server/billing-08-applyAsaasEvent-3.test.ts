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
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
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
    expect(harness.tx.charge.count).toHaveBeenCalledWith({
      where: {
        consumerAccountId: ACCOUNT_ID,
        id: { not: CHARGE_ID },
        status: 'PAGA',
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

  it('ativa itens pendentes quando a cobrança quitada não é a 1ª licença', async () => {
    harness.tx.asaasEvent.create.mockResolvedValue({ id: 'event-1' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      items: [{ type: 'SERVICO' }],
    });
    harness.tx.charge.count.mockResolvedValue(1);
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'item-2' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([{ id: 'item-2', serialNumber: null }]);
    harness.tx.contractItem.update.mockResolvedValue({});

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.contractItem.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ activationStatus: 'ATIVO' }),
      }),
    );
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ activatedItems: 1 }),
      }),
    });
  });
});
