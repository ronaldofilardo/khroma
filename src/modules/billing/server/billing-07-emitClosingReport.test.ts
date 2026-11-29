import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { REPORT_ID, buildSession, FROZEN_NOW } from './billing-test-data';
import { emitClosingReport } from './closing-report-emission-service';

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

describe('emitClosingReport (Emissão do fechamento)', () => {
  it('emite com vencimento em 10 dias e audita', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'GERADO',
      period: '2026-11',
      totalAmount: 102,
    });
    harness.tx.closingReport.update.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      dueDate: new Date('2026-12-02T12:00:00.000Z'),
    });

    const result = await emitClosingReport(buildSession(), { reportId: REPORT_ID });

    expect(result.status).toBe('AGUARDANDO_PAGAMENTO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID, organizationId: 'org-1' },
      data: {
        status: 'AGUARDANDO_PAGAMENTO',
        dueDate: new Date('2026-12-02T12:00:00.000Z'),
        asaasChargeId: expect.stringMatching(/^asaas_sim_/),
      },
    });
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'EMIT_CLOSING_REPORT',
        before: expect.objectContaining({ status: 'GERADO' }),
        after: expect.objectContaining({ total: 102 }),
      }),
    });
  });

  it('recusa fechamento inexistente na organização', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);

    await expect(emitClosingReport(buildSession(), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: 'Fechamento não encontrado.',
    });
  });

  it('recusa emissão repetida', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'AGUARDANDO_PAGAMENTO',
      period: '2026-11',
      totalAmount: 102,
    });

    await expect(emitClosingReport(buildSession(), { reportId: REPORT_ID })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Fechamento já emitido ou encerrado.',
    });
  });

  it('valida o identificador do relatório', async () => {
    await expect(emitClosingReport(buildSession(), { reportId: 'x' })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos para emissão.',
    });
    expect(harness.permissions).toEqual([]);
  });

  it('recusa papel sem billing:manage, antes do escopo', async () => {
    await expect(
      emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID }),
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Ação não autorizada para o papel SUPORTE.',
    });
    expect(harness.permissions).toEqual([]);
  });
});
