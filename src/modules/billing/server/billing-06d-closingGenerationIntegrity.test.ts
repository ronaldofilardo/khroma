import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { ACCOUNT_ID, CHARGE_ID, REPORT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { generateClosingReport } from './closing-report-generation-service';

const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';
const PREVIOUS_ID = '22222222-2222-4222-8222-222222222222';
const input = { period: '2026-11', integratorOrganizationId: INTEGRATOR_ID };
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
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('generateClosingReport (integridade F37)', () => {
  it('bloqueia geração quando integrador não possui dia de acerto', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'mgr-1', settlementDay: null });

    await expect(generateClosingReport(buildSession('SUPORTE'), input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Integrador sem data de acerto cadastrada. Cadastre antes de gerar o fechamento.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('preserva cutoffDate da v1, exclui v1 de existingFeeLines e audita no integrador', async () => {
    const v1Cutoff = new Date('2026-11-25T12:00:00.000Z');
    harness.tx.closingReport.findFirst
      .mockResolvedValueOnce({ id: PREVIOUS_ID, version: 1, status: 'GERADO', cutoffDate: v1Cutoff })
      .mockResolvedValueOnce(null);
    harness.tx.closingReportDispute.count.mockResolvedValue(0);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'mgr-1', settlementDay: 15 });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.closingReportLine.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([
      {
        id: CHARGE_ID,
        consumerAccountId: ACCOUNT_ID,
        period: '2026-11',
        consumerAccount: { name: 'Conta Beta' },
        items: [{ id: 'fee-1' }],
      },
    ]);
    harness.tx.closingReport.create.mockResolvedValue({ id: REPORT_ID });

    await generateClosingReport(buildSession('SUPORTE'), input);

    expect(harness.tx.closingReportLine.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          report: { status: { notIn: ['SUBSTITUIDO', 'CANCELADO'] }, id: { not: PREVIOUS_ID } },
        }),
      }),
    );
    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ version: 2, cutoffDate: v1Cutoff, totalAmount: 2 }),
      include: { lines: true },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ organizationId: INTEGRATOR_ID }),
    });
  });
});
