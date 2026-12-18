import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { settleClosingReport, settleComplementCharge } from './closing-settlement-service';
import { resolveClosingDispute } from './closing-dispute-resolution-service';
import { emitClosingReport } from './closing-report-emission-service';

const COMPLEMENT_ID = '22222222-2222-4222-8222-222222222222';
const DISPUTE_ID = '33333333-3333-4333-8333-333333333333';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('quitação manual do fechamento e complementar', () => {
  it('quita ClosingReport em aberto, libera bloqueios e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'int-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });
    harness.tx.accessBlock.findMany.mockResolvedValue([{ id: 'blk-1' }]);
    harness.tx.accessBlock.updateMany.mockResolvedValue({ count: 1 });

    const updated = await settleClosingReport(buildSession('SUPORTE'), { id: REPORT_ID });

    expect(updated.status).toBe('QUITADO');
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'QUIT_CLOSING_REPORT_MANUAL' }),
    });
  });

  it('quita ClosingComplementCharge e recusa repetida', async () => {
    harness.tx.closingComplementCharge.findFirst.mockResolvedValue({
      id: COMPLEMENT_ID,
      organizationId: 'int-1',
      status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingComplementCharge.update.mockResolvedValue({
      id: COMPLEMENT_ID,
      status: 'QUITADO',
    });
    harness.tx.accessBlock.findMany.mockResolvedValue([]);

    const updated = await settleComplementCharge(buildSession('SUPORTE'), { id: COMPLEMENT_ID });
    expect(updated.status).toBe('QUITADO');

    harness.tx.closingComplementCharge.findFirst.mockResolvedValue({
      id: COMPLEMENT_ID,
      organizationId: 'int-1',
      status: 'QUITADO',
    });
    await expect(
      settleComplementCharge(buildSession('SUPORTE'), { id: COMPLEMENT_ID }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('SUPORTE resolve contestação de integrador sem gestor', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID,
      status: 'ABERTA',
      managerId: null,
    });
    harness.tx.closingReportDispute.update.mockResolvedValue({
      id: DISPUTE_ID,
      status: 'CANCELADA',
    });

    const resolved = await resolveClosingDispute(buildSession('SUPORTE'), {
      disputeId: DISPUTE_ID,
      decision: 'CANCELADA',
      note: 'Cancelado após análise do SUPORTE.',
    });
    expect(resolved.status).toBe('CANCELADA');
  });

  it('encerra como QUITADO quando todas as linhas foram canceladas (saldo líquido zero)', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: 'int-1',
      status: 'GERADO',
      period: '2026-11',
      totalAmount: 100,
      cutoffDate: new Date('2026-11-21T12:00:00.000Z'),
    });
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      { status: 'CANCELADA', line: { amount: 100 } },
    ]);
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });

    const updated = await emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID });
    expect(updated.status).toBe('QUITADO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID },
      data: { status: 'QUITADO', heldAmount: 100, asaasChargeId: null, paidAt: FROZEN_NOW },
    });
  });
});
