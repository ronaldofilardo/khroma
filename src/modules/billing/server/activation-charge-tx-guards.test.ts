import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { ensureActivationChargeInTx } from './activation-charge-tx-service';

function serviceRow(
  id: string,
  productId: string,
  amount: number,
  activationStatus = 'AGUARDANDO_PAGAMENTO',
) {
  return {
    id,
    productId,
    description: `Servico ${id}`,
    status: 'LIGADO' as const,
    activationStatus,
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

describe('activation-charge-tx guards e sync ao desligar', () => {
  it('não sequestra cobrança UNICO aberta e cria cobrança SERVICO para novos serviços', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-1', 'prod-1', 100, 'ATIVO'), serviceRow('sv-2', 'prod-2', 50)],
    });
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-unico', status: 'EMITIDA', boletoSentAt: null, split: 'UNICO' },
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
    expect(harness.tx.chargeItem.deleteMany).not.toHaveBeenCalled();
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ split: 'SERVICO', totalAmount: 52 }),
      }),
    );
  });

  it('recomposição de rascunho complementar não recobra serviços já pagos', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [
        serviceRow('sv-paid', 'prod-1', 100, 'ATIVO'),
        serviceRow('sv-new-1', 'prod-2', 50),
        serviceRow('sv-new-2', 'prod-3', 30),
      ],
    });
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-draft', status: 'EMITIDA', boletoSentAt: null, split: 'SERVICO' },
      { id: 'charge-paid', status: 'PAGA', boletoSentAt: FROZEN_NOW, split: 'SERVICO' },
    ]);
    harness.tx.chargeItem.findMany
      .mockResolvedValueOnce([{ contractItemId: 'sv-new-1' }])
      .mockResolvedValueOnce([{ contractItemId: 'sv-paid' }]);
    harness.tx.chargeItem.deleteMany.mockResolvedValue({ count: 1 });
    harness.tx.charge.update.mockResolvedValue({ id: 'charge-draft' });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBe('charge-draft');
    expect(harness.tx.charge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalAmount: 82 }) }),
    );
  });

  it('serviço religado (AGUARDANDO_PAGAMENTO) gera nova cobrança mesmo após PAGA anterior', async () => {
    harness.tx.consumerAccount.findFirst.mockResolvedValue({
      id: ACCOUNT_ID,
      dueDay: 20,
      items: [serviceRow('sv-1', 'prod-1', 100, 'AGUARDANDO_PAGAMENTO')],
    });
    harness.tx.charge.findMany.mockResolvedValue([
      { id: 'charge-old', status: 'PAGA', boletoSentAt: FROZEN_NOW, split: 'SERVICO' },
    ]);
    harness.tx.chargeItem.findMany.mockResolvedValue([{ contractItemId: 'sv-1' }]);
    harness.tx.charge.create.mockResolvedValue({ id: 'charge-rebind', items: [] });

    const chargeId = await ensureActivationChargeInTx(
      harness.tx as unknown as TenantTransaction,
      buildSession(),
      ACCOUNT_ID,
      FROZEN_NOW,
    );

    expect(chargeId).toBe('charge-rebind');
    expect(harness.tx.charge.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalAmount: 102 }) }),
    );
  });
});
