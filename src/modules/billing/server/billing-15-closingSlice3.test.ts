import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { openClosingDispute } from './closing-dispute-service';
import { withdrawClosingDispute } from './closing-dispute-withdraw-service';
import { finalizeIntegratorClosing } from './closing-integrator-finalize-service';

const LINE_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const DISPUTE_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const FUTURE_CUTOFF = new Date('2026-11-25T12:00:00.000Z');
const deadlines = [
  {
    id: 'cfg-1', version: 2, contestationDays: 7, minDaysBeforeDue: 5,
    validFrom: new Date('2026-11-01T00:00:00.000Z'), validTo: null,
  },
];

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Slice 3 — contestação 1-clique (2ª/3ª+), desfazer e finalização antecipada', () => {
  it('recusa contestação de linha FEE e de 1ª licença informativa', async () => {
    harness.tx.closingReportLine.findFirst.mockResolvedValue({
      id: LINE_ID, reportId: REPORT_ID, type: 'FEE', informational: false, licenseCycle: null,
    });
    await expect(
      openClosingDispute(buildSession('INTEGRADOR'), { lineId: LINE_ID, reasonCode: 'LICENCA_INATIVA' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    harness.tx.closingReportLine.findFirst.mockResolvedValue({
      id: LINE_ID, reportId: REPORT_ID, type: 'LICENSE', informational: true, licenseCycle: 1,
    });
    await expect(
      openClosingDispute(buildSession('INTEGRADOR'), { lineId: LINE_ID, reasonCode: 'LICENCA_INATIVA' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('permite contestação 1-clique sem texto livre quando reasonCode estruturado é informado', async () => {
    harness.tx.closingReportLine.findFirst.mockResolvedValue({
      id: LINE_ID, reportId: REPORT_ID, type: 'LICENSE', informational: false, licenseCycle: 2,
    });
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID, status: 'GERADO', cutoffDate: FUTURE_CUTOFF, managerId: 'mgr-1',
    });
    harness.tx.closingReportDispute.findFirst.mockResolvedValue(null);
    harness.tx.closingReportDispute.create.mockResolvedValue({ id: DISPUTE_ID, status: 'ABERTA' });

    const created = await openClosingDispute(buildSession('INTEGRADOR'), {
      lineId: LINE_ID,
      reasonCode: 'LICENCA_INATIVA',
    });
    expect(created.id).toBe(DISPUTE_ID);
  });

  it('retira contestação aberta via DELETE e audita antes do corte (G14)', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID, status: 'ABERTA', lineId: LINE_ID, reportId: REPORT_ID,
      report: { status: 'GERADO', cutoffDate: FUTURE_CUTOFF },
    });
    harness.tx.closingReportDispute.deleteMany.mockResolvedValue({ count: 1 });

    const res = await withdrawClosingDispute(buildSession('INTEGRADOR'), { disputeId: DISPUTE_ID });

    expect(res).toEqual({ id: DISPUTE_ID, withdrawn: true });
    expect(harness.tx.closingReportDispute.deleteMany).toHaveBeenCalledWith({ where: { id: DISPUTE_ID, status: 'ABERTA' } });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'WITHDRAW_CLOSING_DISPUTE', entityId: DISPUTE_ID }),
    });
  });

  it('integrador finaliza antecipado, gera boleto líquido com aceite e ajusta vencimento mínimo', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID, organizationId: 'org-1', status: 'GERADO',
      period: '2026-10', totalAmount: 200, cutoffDate: FUTURE_CUTOFF,
    });
    harness.tx.closingReportDispute.findMany.mockResolvedValue([{ status: 'ABERTA', line: { amount: 50 } }]);
    harness.tx.organization.findUnique.mockResolvedValue({ settlementDay: 24 });
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.closingReport.update.mockResolvedValue({
      id: REPORT_ID, status: 'AGUARDANDO_PAGAMENTO', dueDate: new Date('2026-11-27T12:00:00.000Z'),
    });

    const updated = await finalizeIntegratorClosing(buildSession('INTEGRADOR'), { reportId: REPORT_ID });

    expect(updated.status).toBe('AGUARDANDO_PAGAMENTO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, status: 'GERADO' },
      data: expect.objectContaining({
        status: 'AGUARDANDO_PAGAMENTO',
        heldAmount: 50,
        acceptedAt: FROZEN_NOW,
        acceptedBy: 'actor-1',
        dueDate: new Date('2026-11-27T12:00:00.000Z'),
      }),
    });
  });
});
