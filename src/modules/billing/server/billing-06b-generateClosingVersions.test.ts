import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { REPORT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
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

describe('generateClosingReport (versões do fechamento)', () => {
  it('substitui a versão aberta anterior quando não há contestação aberta', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: PREVIOUS_ID,
      version: 1,
      status: 'GERADO',
      cutoffDate: new Date('2026-11-25T12:00:00.000Z'),
    });
    harness.tx.closingReportDispute.count.mockResolvedValue(0);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'manager-1', settlementDay: 10 });
    harness.tx.consumerAccount.findMany.mockResolvedValue([]);
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.closingReport.create.mockResolvedValue({ id: REPORT_ID });

    await generateClosingReport(buildSession('SUPORTE'), input);

    expect(harness.tx.closingReport.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ version: 2 }),
      include: { lines: true },
    });
    expect(harness.tx.closingReport.updateMany).toHaveBeenCalledWith({
      where: { id: PREVIOUS_ID, status: { in: ['GERADO', 'AGUARDANDO_RESOLUCAO'] } },
      data: { status: 'SUBSTITUIDO', supersededById: REPORT_ID },
    });
  });

  it('recusa nova versão enquanto houver contestação aberta', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: PREVIOUS_ID,
      version: 1,
      status: 'GERADO',
      cutoffDate: new Date('2026-11-25T12:00:00.000Z'),
    });
    harness.tx.closingReportDispute.count.mockResolvedValue(2);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue(deadlines);

    await expect(generateClosingReport(buildSession('SUPORTE'), input)).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Há contestações abertas. Resolva-as antes de gerar nova versão.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });

  it('recusa nova versão de fechamento já emitido', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: PREVIOUS_ID,
      version: 1,
      status: 'AGUARDANDO_PAGAMENTO',
      cutoffDate: new Date('2026-11-25T12:00:00.000Z'),
    });

    await expect(generateClosingReport(buildSession('SUPORTE'), input)).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Fechamento já emitido, substituído ou encerrado.',
    });
    expect(harness.tx.closingReport.create).not.toHaveBeenCalled();
  });
});
