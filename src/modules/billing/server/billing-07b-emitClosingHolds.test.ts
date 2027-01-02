import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { REPORT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { emitClosingReport } from './closing-report-emission-service';

const CUTOFF_PASSED = new Date('2026-11-21T12:00:00.000Z');
const CUTOFF_OPEN = new Date('2026-11-25T12:00:00.000Z');
const deadlines = [
  {
    id: 'cfg-1',
    version: 1,
    contestationDays: 5,
    minDaysBeforeDue: 3,
    validFrom: new Date('2026-11-01T00:00:00.000Z'),
    validTo: null,
  },
];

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

function mockReadyReport(cutoffDate: Date) {
  harness.tx.closingReport.findFirst.mockResolvedValue({
    id: REPORT_ID,
    organizationId: 'int-1',
    status: 'GERADO',
    period: '2026-11',
    totalAmount: 102,
    cutoffDate,
  });
  harness.tx.organization.findUnique.mockResolvedValue({ settlementDay: 2 });
  harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
}

describe('emitClosingReport (retenção e contestação)', () => {
  it('retira da cobrança principal as linhas em contestação aberta ou cancelada', async () => {
    mockReadyReport(CUTOFF_PASSED);
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      { id: 'd-1', status: 'ABERTA', line: { amount: 2 } },
      { id: 'd-2', status: 'ABERTA', line: { amount: 5 } },
    ]);
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'AGUARDANDO_PAGAMENTO' });

    await emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID });

    expect(harness.tx.closingReport.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ heldAmount: 7 }) }),
    );
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        after: expect.objectContaining({ excludedAmount: 7, chargedAmount: 95 }),
      }),
    });
  });

  it('recusa emissão antes do fim da contestação', async () => {
    mockReadyReport(CUTOFF_OPEN);

    await expect(emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'A contestação deste fechamento ainda está aberta.',
    });
    expect(harness.tx.closingReport.update).not.toHaveBeenCalled();
  });
});
