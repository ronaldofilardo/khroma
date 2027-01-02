import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { resolveClosingDispute } from './closing-dispute-resolution-service';
import { resolveClosingDisputesBatch } from './closing-dispute-batch-resolution-service';
import { listOpenDisputesForManager } from './closing-dispute-read-service';

const DISPUTE_1 = 'ffffffff-ffff-4fff-8fff-fffffffffff1';
const DISPUTE_2 = 'ffffffff-ffff-4fff-8fff-fffffffffff2';
const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Slice 4 — resolução, guarda G5, lote, histórico e SLA', () => {
  it('recusa resolução em fechamento SUBSTITUIDO e exige justificativa ao cancelar (G5)', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_1, status: 'ABERTA', managerId: 'org-1', organizationId: INTEGRATOR_ID,
      reportId: REPORT_ID, report: { id: REPORT_ID, status: 'SUBSTITUIDO' },
    });
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'org-1' });

    await expect(
      resolveClosingDispute(buildSession('GESTOR'), {
        disputeId: DISPUTE_1,
        decision: 'CONFIRMADA',
        note: 'Validado pelo gestor.',
      }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_1, status: 'ABERTA', managerId: 'org-1', organizationId: INTEGRATOR_ID,
      reportId: REPORT_ID, report: { id: REPORT_ID, status: 'GERADO' },
    });

    await expect(
      resolveClosingDispute(buildSession('GESTOR'), { disputeId: DISPUTE_1, decision: 'CANCELADA', note: '   ' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('grava resolutionNote obrigatória e sincroniza heldAmount pós-emissão (G5/D5/G13)', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_1, status: 'ABERTA', managerId: 'org-1', organizationId: INTEGRATOR_ID,
      reportId: REPORT_ID, report: { id: REPORT_ID, status: 'AGUARDANDO_PAGAMENTO' },
    });
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'org-1' });
    harness.tx.closingReportDispute.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.closingReportDispute.findMany.mockResolvedValue([{ line: { amount: 40 } }]);
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, heldAmount: 40 });

    await resolveClosingDispute(buildSession('GESTOR'), {
      disputeId: DISPUTE_1, decision: 'CONFIRMADA', note: 'Confirmado apos analise.',
    });

    expect(harness.tx.closingReportDispute.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: DISPUTE_1, status: 'ABERTA' },
        data: expect.objectContaining({ resolutionNote: 'Confirmado apos analise.' }),
      }),
    );
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID },
      data: { heldAmount: 40 },
    });
  });

  it('resolve em lote por integrador com auditoria individual', async () => {
    harness.tx.closingReportDispute.findMany
      .mockResolvedValueOnce([
        { id: DISPUTE_1, status: 'ABERTA', managerId: 'org-1', organizationId: INTEGRATOR_ID, reportId: REPORT_ID, report: { id: REPORT_ID, status: 'GERADO' } },
        { id: DISPUTE_2, status: 'ABERTA', managerId: 'org-1', organizationId: INTEGRATOR_ID, reportId: REPORT_ID, report: { id: REPORT_ID, status: 'GERADO' } },
      ]);
    harness.tx.organization.findMany.mockResolvedValue([{ id: INTEGRATOR_ID, managerId: 'org-1' }]);

    const res = await resolveClosingDisputesBatch(buildSession('GESTOR'), {
      disputeIds: [DISPUTE_1, DISPUTE_2],
      decision: 'CANCELADA',
      note: 'Licenças já encerradas no período anterior.',
    });

    expect(res).toEqual({ resolvedCount: 2, decision: 'CANCELADA' });
    expect(harness.tx.closingReportDispute.update).toHaveBeenCalledTimes(2);
    expect(harness.tx.auditLog.create).toHaveBeenCalledTimes(2);
  });

  it('lista histórico RESOLVIDAS e calcula slaStatus ATRASADA quando passa do limite', async () => {
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      {
        id: DISPUTE_1, status: 'CONFIRMADA', organizationId: INTEGRATOR_ID, managerId: null,
        reasonCode: 'VALOR_DIVERGENTE', reason: 'Divergente', resolutionNote: 'Validado',
        openedAt: new Date('2026-11-10T12:00:00.000Z'), resolvedAt: FROZEN_NOW,
        report: { period: '2026-11', status: 'AGUARDANDO_PAGAMENTO', cutoffDate: null, dueDate: new Date('2026-11-24T12:00:00.000Z') },
        line: { description: 'Licença A', amount: 80 },
      },
    ]);
    harness.tx.organization.findMany.mockResolvedValue([{ id: INTEGRATOR_ID, name: 'Integrador Alfa' }]);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue([]);

    const rows = await listOpenDisputesForManager(buildSession('SUPORTE'), 'RESOLVIDAS');

    expect(rows[0]).toMatchObject({
      id: DISPUTE_1,
      status: 'CONFIRMADA',
      reasonCode: 'VALOR_DIVERGENTE',
      resolutionNote: 'Validado',
      slaStatus: 'ATRASADA',
    });
  });
});
