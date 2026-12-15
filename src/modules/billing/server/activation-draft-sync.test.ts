import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { syncDraftActivationOnDisableInTx } from './activation-draft-sync';

function serviceRow(id: string, productId: string, amount: number) {
  return {
    id,
    productId,
    description: `Servico ${id}`,
    status: 'LIGADO' as const,
    activationStatus: 'AGUARDANDO_PAGAMENTO',
    product: {
      code: 'PRD-1',
      active: true,
      isHardware: false,
      hasComodato: false,
      licensePrices: [{ validFrom: new Date('2026-01-01T00:00:00.000Z'), validTo: null, amount }],
    },
  };
}

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.tx.organization.findUnique.mockResolvedValue({ paymentFlow: 'DIRETO', managerId: 'mgr-1' });
  harness.tx.auditLog.create.mockResolvedValue({});
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

describe('syncDraftActivationOnDisableInTx', () => {
  it('cancela o rascunho SERVICO sem boleto quando não restam serviços ligados', async () => {
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-draft', status: 'EMITIDA', boletoSentAt: null, split: 'SERVICO' },
    ]);
    harness.tx.consumerAccount.findFirst.mockResolvedValue({ id: ACCOUNT_ID, dueDay: 20, items: [] });
    harness.tx.charge.update.mockResolvedValue({ id: 'charge-draft', status: 'CANCELADA' });

    const result = await syncDraftActivationOnDisableInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(result).toBeNull();
    expect(harness.tx.charge.update).toHaveBeenCalledWith({
      where: { id: 'charge-draft', organizationId: 'org-1' },
      data: { status: 'CANCELADA' },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ action: 'CANCEL_EMPTY_ACTIVATION_DRAFT' }) }),
    );
  });

  it('recompõe o rascunho SERVICO mantendo apenas os serviços restantes não pagos', async () => {
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-draft', status: 'EMITIDA', boletoSentAt: null, split: 'SERVICO' },
    ]);
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-remaining', 'prod-2', 60)],
    });
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'sv-disabled' }]);
    harness.tx.chargeItem.deleteMany.mockResolvedValue({ count: 1 });
    harness.tx.charge.update.mockResolvedValue({ id: 'charge-draft' });

    const result = await syncDraftActivationOnDisableInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(result).toBe('charge-draft');
    expect(harness.tx.charge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalAmount: 62 }) }),
    );
  });
});
