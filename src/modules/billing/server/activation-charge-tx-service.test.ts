import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { ensureActivationChargeInTx } from './activation-charge-tx-service';

function serviceRow(id: string, productId: string, isHardware: boolean, amount: number) {
  return {
    id,
    productId,
    description: 'Item de teste',
    status: 'LIGADO' as const,
    product: {
      code: 'PRD-1',
      active: true,
      isHardware,
      hasComodato: isHardware,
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

describe('activation-charge-tx-service', () => {
  it('retorna null sem erro quando há apenas hardware ligado (sem serviços)', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('hw-1', 'prod-hw', true, 100)],
    });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBeNull();
    expect(harness.tx.charge.create).not.toHaveBeenCalled();
  });

  it('cria 1ª cobrança SERVICO na mesma transação quando há serviço ligado', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-1', 'prod-sv', false, 100)],
    });
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-first', items: [] });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBe('charge-first');
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ split: 'SERVICO', totalAmount: 102 }),
      }),
    );
  });

  it('recompõe cobrança aberta quando boletoSentAt é null', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-1', 'prod-sv', false, 100), serviceRow('sv-2', 'prod-sv-2', false, 50)],
    });
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-draft', status: 'EMITIDA', boletoSentAt: null, split: 'SERVICO' },
    ]);
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'sv-1' }]);
    harness.tx.chargeItem.deleteMany.mockResolvedValue({ count: 1 });
    harness.tx.charge.update.mockResolvedValue({ id: 'charge-draft' });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBe('charge-draft');
    expect(harness.tx.chargeItem.deleteMany).toHaveBeenCalledWith({ where: { chargeId: 'charge-draft' } });
    expect(harness.tx.charge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalAmount: 152 }) }),
    );
  });

  it('gera cobrança complementar apenas com novos serviços quando boleto anterior já foi enviado', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-1', 'prod-sv', false, 100), serviceRow('sv-2', 'prod-sv-2', false, 50)],
    });
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-sent', status: 'EMITIDA', boletoSentAt: new Date('2026-11-20T00:00:00.000Z') },
    ]);
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'sv-1' }]);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-comp', items: [] });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBe('charge-comp');
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ split: 'SERVICO', totalAmount: 52 }),
      }),
    );
  });
});
