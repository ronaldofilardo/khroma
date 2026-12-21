import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { REPORT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { emitClosingReport } from './closing-report-emission-service';

const CUTOFF_PASSED = new Date('2026-11-21T12:00:00.000Z');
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

describe('emitClosingReport (cobrança principal depois do corte)', () => {
  it('emite com vencimento no dia de acerto do integrador e audita, sem linhas retidas', async () => {
    mockReadyReport(CUTOFF_PASSED);
    harness.tx.closingReportDispute.findMany.mockResolvedValue([]);
    harness.tx.closingReport.update.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      dueDate: new Date('2026-12-02T12:00:00.000Z'),
    });

    const result = await emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID });

    expect(result.status).toBe('AGUARDANDO_PAGAMENTO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, status: 'GERADO' },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: new Date('2026-12-02T12:00:00.000Z'),
        heldAmount: 0,
        asaasChargeId: expect.stringMatching(/^asaas_sim_/),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'EMIT_CLOSING_REPORT',
        before: expect.objectContaining({ status: 'GERADO' }),
        after: expect.objectContaining({ total: 102, excludedAmount: 0, chargedAmount: 102 }),
      }),
    });
  });

  it('recusa emissão repetida', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      period: '2026-11',
      totalAmount: 102,
      cutoffDate: CUTOFF_PASSED,
    });

    await expect(emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Fechamento já emitido ou encerrado.',
    });
  });

  it('recusa fechamento inexistente', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);

    await expect(emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Fechamento não encontrado.',
    });
  });

  it('recusa emissão de integrador sem data de acerto', async () => {
    mockReadyReport(CUTOFF_PASSED);
    harness.tx.closingReportDispute.findMany.mockResolvedValue([]);
    harness.tx.organization.findUnique.mockResolvedValue({ settlementDay: null });

    await expect(emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Integrador sem data de acerto cadastrada. Cadastre antes de emitir o fechamento.',
    });
  });

  it('valida o identificador do relatório', async () => {
    await expect(emitClosingReport(buildSession('SUPORTE'), { reportId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para emissão.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem closing:emit, antes do escopo', async () => {
    await expect(emitClosingReport(buildSession('INTEGRADOR'), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel INTEGRADOR.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
