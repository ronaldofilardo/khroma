import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { emitClosingReport } from './closing-report-emission-service';
import { generateClosingReport } from './closing-report-generation-service';
import { ensureAccessState } from './access-state';
import { settleClosingReport } from './closing-settlement-service';
import { resolveClosingDispute } from './closing-dispute-resolution-service';

const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';
const DISPUTE_ID = '33333333-3333-4333-8333-333333333333';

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

describe('Slice 2 — deadlocks, prazos, G9/G11 e transferência de gestor', () => {
  it('G3: move para AGUARDANDO_RESOLUCAO quando saldo líquido é zero com disputa ABERTA', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      organizationId: INTEGRATOR_ID,
      status: 'GERADO',
      period: '2026-11',
      totalAmount: 100,
      cutoffDate: new Date('2026-11-21T12:00:00.000Z'),
    });
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      { status: 'ABERTA', line: { amount: 100 } },
    ]);
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'AGUARDANDO_RESOLUCAO' });

    const updated = await emitClosingReport(buildSession('SUPORTE'), { reportId: REPORT_ID });

    expect(updated.status).toBe('AGUARDANDO_RESOLUCAO');
    expect(harness.tx.closingReport.update).toHaveBeenCalledWith({
      where: { id: REPORT_ID },
      data: { status: 'AGUARDANDO_RESOLUCAO', heldAmount: 100, asaasChargeId: null },
    });
  });

  it('G4: recusa geração quando corte + antecedência mínima ultrapassa o dia de acerto', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue(null);
    harness.tx.supportDeadlineConfig.findMany.mockResolvedValue([
      {
        id: 'cfg-1', version: 1, contestationDays: 10, minDaysBeforeDue: 5,
        validFrom: new Date('2026-11-01T00:00:00.000Z'), validTo: null,
      },
    ]);
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'mgr-1', settlementDay: 2 });

    await expect(
      generateClosingReport(buildSession('SUPORTE'), { period: '2026-11', integratorOrganizationId: INTEGRATOR_ID }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('G9: ensureAccessState marca complementar vencida como VENCIDO e abre bloco INTEGRADOR', async () => {
    harness.tx.charge.findMany.mockResolvedValue([]);
    harness.tx.closingReport.findMany.mockResolvedValue([]);
    harness.tx.delinquencyPolicy.findMany.mockResolvedValue([]);
    harness.tx.closingComplementCharge.findMany.mockResolvedValue([
      { id: 'comp-1', dueDate: new Date('2026-11-20T12:00:00.000Z'), status: 'AGUARDANDO_PAGAMENTO' },
    ]);
    harness.tx.closingComplementCharge.updateMany.mockResolvedValue({ count: 1 });
    harness.tx.accessBlock.findFirst.mockResolvedValue(null);
    harness.tx.accessBlock.create.mockResolvedValue({ id: 'blk-1' });

    await ensureAccessState(INTEGRATOR_ID);

    expect(harness.tx.closingComplementCharge.updateMany).toHaveBeenCalledWith({
      where: { id: 'comp-1', status: 'AGUARDANDO_PAGAMENTO' },
      data: { status: 'VENCIDO' },
    });
    expect(harness.tx.accessBlock.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ scope: 'INTEGRADOR' }) }),
    );
  });

  it('G11: quitação não libera bloco INTEGRADOR se houver outro relatório ou complementar VENCIDO', async () => {
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID, organizationId: INTEGRATOR_ID, status: 'AGUARDANDO_PAGAMENTO',
    });
    harness.tx.closingReport.update.mockResolvedValue({ id: REPORT_ID, status: 'QUITADO' });
    harness.tx.closingReport.count.mockResolvedValue(1);
    harness.tx.closingComplementCharge.count.mockResolvedValue(0);

    await settleClosingReport(buildSession('SUPORTE'), { id: REPORT_ID });

    expect(harness.tx.accessBlock.findMany).not.toHaveBeenCalled();
  });

  it('transferência de gestor usa managerId ao vivo da organização na resolução', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID, status: 'ABERTA', managerId: 'gestor-antigo', organizationId: INTEGRATOR_ID,
    });
    harness.tx.organization.findUnique.mockResolvedValue({ managerId: 'org-1' });
    harness.tx.closingReportDispute.update.mockResolvedValue({ id: DISPUTE_ID, status: 'CONFIRMADA' });

    const resolved = await resolveClosingDispute(buildSession('GESTOR'), {
      disputeId: DISPUTE_ID, decision: 'CONFIRMADA', note: 'Confirmado pelo novo gestor.',
    });

    expect(resolved.status).toBe('CONFIRMADA');
  });
});
