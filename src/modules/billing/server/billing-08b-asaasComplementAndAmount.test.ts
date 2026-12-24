import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID } from './billing-test-data';
import { applyPayment } from './asaas-payment-application-service';
import { applyPaymentDeletion } from './asaas-refund-application-service';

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

describe('Slice 1 — complementar estorno e validação de valor no Asaas', () => {
  it('estorna ClosingComplementCharge quitada e grava auditoria', async () => {
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue(null);
    harness.tx.closingComplementCharge.findUnique.mockResolvedValue({
      id: 'comp-1',
      organizationId: 'org-1',
      status: 'QUITADO',
    });
    harness.tx.closingComplementCharge.update.mockResolvedValue({ id: 'comp-1', status: 'AGUARDANDO_PAGAMENTO' });

    const outcome = await applyPaymentDeletion(harness.tx as unknown as TenantTransaction, 'asaas_comp_1');

    expect(outcome).toBe('PROCESSED');
    expect(harness.tx.closingComplementCharge.update).toHaveBeenCalledWith({
      where: { id: 'comp-1', organizationId: 'org-1' },
      data: { status: 'AGUARDANDO_PAGAMENTO', paidAt: null },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'REFUND_CLOSING_COMPLEMENT' }),
    });
  });

  it('ignora estorno de ClosingComplementCharge não quitada', async () => {
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue(null);
    harness.tx.closingComplementCharge.findUnique.mockResolvedValue({
      id: 'comp-1',
      organizationId: 'org-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });

    const outcome = await applyPaymentDeletion(harness.tx as unknown as TenantTransaction, 'asaas_comp_1');

    expect(outcome).toBe('IGNORED');
    expect(harness.tx.closingComplementCharge.update).not.toHaveBeenCalled();
  });

  it('recusa quitação de fechamento quando valor pago diverge do líquido esperado', async () => {
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'org-1',
      status: 'AGUARDANDO_PAGAMENTO',
      totalAmount: 200,
      heldAmount: 50,
    });

    const outcome = await applyPayment(harness.tx as unknown as TenantTransaction, 'asaas_rep_1', 100);

    expect(outcome).toBe('AMOUNT_MISMATCH');
    expect(harness.tx.closingReport.update).not.toHaveBeenCalled();
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'ASAAS_PAYMENT_AMOUNT_MISMATCH',
        after: { expected: 150, paid: 100 },
      }),
    });
  });

  it('quita fechamento normalmente quando valor pago confere com total menos retido', async () => {
    harness.tx.charge.findUnique.mockResolvedValue(null);
    harness.tx.closingReport.findUnique.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'org-1',
      status: 'AGUARDANDO_PAGAMENTO',
      totalAmount: 200,
      heldAmount: 50,
    });
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const outcome = await applyPayment(harness.tx as unknown as TenantTransaction, 'asaas_rep_1', 150);

    expect(outcome).toBe('PROCESSED');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1', status: 'AGUARDANDO_PAGAMENTO' },
      data: { status: 'QUITADO', paidAt: FROZEN_NOW },
    });
  });
});
