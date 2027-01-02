import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  applyComodatoInstallmentPayment,
  applyComodatoInstallmentRefund,
} from './asaas-comodato-webhook';

function makeWebhookTx(status: string, siblingStatus: string, amount = 200) {
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    comodatoInstallment: {
      findUnique: vi.fn().mockResolvedValue({
        id: 'inst-1',
        comodatoChargeId: 'com-1',
        organizationId: 'org-int',
        status,
        amount,
        comodatoCharge: {
          installments: [
            { id: 'inst-1', status },
            { id: 'inst-2', status: siblingStatus },
          ],
        },
      }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    comodatoCharge: { update: vi.fn().mockResolvedValue({}) },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe('asaas-comodato-webhook', () => {
  it('quita a última parcela e promove cabeçalho ComodatoCharge para PAGA', async () => {
    const tx = makeWebhookTx('EMITIDA', 'PAGA');
    const result = await applyComodatoInstallmentPayment(tx as unknown as TenantTransaction, 'asaas_sim_1', 200);

    expect(result).toBe('PROCESSED');
    expect(tx.comodatoInstallment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PAGA' }) }),
    );
    expect(tx.comodatoCharge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PAGA', confirmedBy: 'GATEWAY' }) }),
    );
  });

  it('ignora re-quitação de parcela ESTORNADA', async () => {
    const tx = makeWebhookTx('ESTORNADA', 'EMITIDA');
    const result = await applyComodatoInstallmentPayment(tx as unknown as TenantTransaction, 'asaas_sim_1', 200);

    expect(result).toBe('IGNORED');
    expect(tx.comodatoInstallment.updateMany).not.toHaveBeenCalled();
  });

  it('bloqueia pagamento a menor com AMOUNT_MISMATCH', async () => {
    const tx = makeWebhookTx('EMITIDA', 'EMITIDA', 200);
    const result = await applyComodatoInstallmentPayment(tx as unknown as TenantTransaction, 'asaas_sim_1', 150);

    expect(result).toBe('AMOUNT_MISMATCH');
    expect(tx.comodatoInstallment.updateMany).not.toHaveBeenCalled();
  });

  it('estorna parcela quitada e recalcula cabeçalho ComodatoCharge para ESTORNADA', async () => {
    const tx = makeWebhookTx('PAGA', 'EMITIDA');
    const result = await applyComodatoInstallmentRefund(tx as unknown as TenantTransaction, 'asaas_sim_1');

    expect(result).toBe('PROCESSED');
    expect(tx.comodatoInstallment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'ESTORNADA', paidAt: null } }),
    );
    expect(tx.comodatoCharge.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'ESTORNADA' } }),
    );
  });
});
