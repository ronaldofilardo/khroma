import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, ACCOUNT_ID, CHARGE_ID, paymentReceived, buildSession } from './billing-test-data';
import { markOwnChargePaid } from './consumer-charge-mark-paid-service';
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

describe('guardas de split na 1ª licença e revogação por estorno', () => {
  it('markOwnChargePaid recusa 2º boleto split SERVICO mesmo com pagamento prévio', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
      organizationId: 'org-1',
      split: 'SERVICO',
    });
    harness.tx.charge.count.mockResolvedValue(1);

    await expect(markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(harness.tx.charge.update).not.toHaveBeenCalled();
  });

  it('markOwnChargePaid mantém bloqueio se restar outro boleto split aberto', async () => {
    harness.tx.charge.findFirst.mockResolvedValue({
      id: CHARGE_ID,
      status: 'EMITIDA',
      channel: 'OWN',
      consumerAccountId: ACCOUNT_ID,
      period: '2026-12',
      organizationId: 'org-1',
      split: 'UNICO',
    });
    harness.tx.charge.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);
    harness.tx.charge.updateMany.mockResolvedValue({ count: 1 });

    await markOwnChargePaid(buildSession(), { chargeId: CHARGE_ID });

    expect(harness.tx.accessBlock.findMany).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ releasedBlocks: 0 }),
      }),
    });
  });

  it('applyPayment não ativa nem desbloqueia 2º boleto split SERVICO com outro aberto', async () => {
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-split', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'EMITIDA',
      split: 'SERVICO',
      items: [{ type: 'SERVICO' }],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'PAGA' });
    harness.tx.charge.count.mockResolvedValueOnce(1).mockResolvedValueOnce(1);

    const result = await applyAsaasEvent(paymentReceived);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.contractItem.update).not.toHaveBeenCalled();
    expect(harness.tx.accessBlock.findMany).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MARK_CHARGE_PAID',
        after: expect.objectContaining({ activatedItems: 0, releasedBlocks: 0 }),
      }),
    });
  });

  it('applyPaymentDeletion revoga ContractItem e EquipmentInventory para BLOQUEADO', async () => {
    const paymentDeleted = {
      id: 'evt-refund-revoke',
      event: 'PAYMENT_DELETED',
      payment: { id: 'asaas_sim_1' },
    };
    harness.tx.asaasEvent.createMany.mockResolvedValue({ count: 1 });
    harness.tx.asaasEvent.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'event-refund', outcome: 'PROCESSING' });
    harness.tx.charge.findUnique.mockResolvedValue({
      id: CHARGE_ID,
      organizationId: 'org-1',
      consumerAccountId: ACCOUNT_ID,
      status: 'PAGA',
      items: [],
      feeEntries: [],
    });
    harness.tx.charge.update.mockResolvedValue({ id: CHARGE_ID, status: 'ESTORNADA' });
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'item-1' }]);
    harness.tx.contractItem.findMany.mockResolvedValue([
      { id: 'item-1', serialNumber: null, parentItem: { serialNumber: 'SN-100' } },
    ]);

    const result = await applyAsaasEvent(paymentDeleted);

    expect(result.outcome).toBe('PROCESSED');
    expect(harness.tx.contractItem.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['item-1'] }, organizationId: 'org-1' },
      data: { activationStatus: 'BLOQUEADO', paymentConfirmedAt: null },
    });
    expect(harness.tx.equipmentInventory.updateMany).toHaveBeenCalledWith({
      where: { serialNumber: { in: ['SN-100'] }, assignedOrgId: 'org-1' },
      data: { activationStatus: 'BLOQUEADO' },
    });
  });
});
