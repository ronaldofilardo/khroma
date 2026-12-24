import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, REPORT_ID, buildSession } from './billing-test-data';
import { openClosingDispute } from './closing-dispute-service';
import { resolveClosingDispute } from './closing-dispute-resolution-service';
import { listOpenDisputesForManager } from './closing-dispute-read-service';

const LINE_ID = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const DISPUTE_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const FUTURE_CUTOFF = new Date('2026-11-25T12:00:00.000Z');
const PAST_CUTOFF = new Date('2026-11-21T12:00:00.000Z');

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('openClosingDispute', () => {
  it('abre contestação antes do corte e registra auditoria', async () => {
    harness.tx.closingReportLine.findFirst.mockResolvedValue({
      id: LINE_ID,
      reportId: REPORT_ID,
      type: 'LICENSE',
      informational: false,
      licenseCycle: 3,
    });
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'GERADO',
      cutoffDate: FUTURE_CUTOFF,
      managerId: 'mgr-1',
    });
    harness.tx.closingReportDispute.findFirst.mockResolvedValue(null);
    harness.tx.closingReportDispute.create.mockResolvedValue({ id: DISPUTE_ID, status: 'ABERTA' });

    const created = await openClosingDispute(buildSession('INTEGRADOR'), {
      lineId: LINE_ID,
      reason: 'Licença já desligada antes do período.',
    });

    expect(created.id).toBe(DISPUTE_ID);
    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'OPEN_CLOSING_DISPUTE', entityId: DISPUTE_ID }),
    });
  });

  it('recusa duplicidade na mesma linha ou fora da janela de corte', async () => {
    harness.tx.closingReportLine.findFirst.mockResolvedValue({
      id: LINE_ID,
      reportId: REPORT_ID,
      type: 'LICENSE',
      informational: false,
      licenseCycle: 3,
    });
    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'GERADO',
      cutoffDate: PAST_CUTOFF,
      managerId: 'mgr-1',
    });

    await expect(
      openClosingDispute(buildSession('INTEGRADOR'), { lineId: LINE_ID, reason: 'Valor divergente.' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    harness.tx.closingReport.findFirst.mockResolvedValue({
      id: REPORT_ID,
      status: 'GERADO',
      cutoffDate: FUTURE_CUTOFF,
      managerId: 'mgr-1',
    });
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({ id: DISPUTE_ID });

    await expect(
      openClosingDispute(buildSession('INTEGRADOR'), { lineId: LINE_ID, reason: 'Repetida.' }),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});

describe('gestor nas contestações', () => {
  it('lista contestações abertas da carteira e resolve como CONFIRMADA', async () => {
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      {
        id: DISPUTE_ID,
        organizationId: 'int-1',
        reason: 'Conferir valor',
        openedAt: FROZEN_NOW,
        report: { period: '2026-11' },
        line: { description: 'Licença', amount: 100 },
      },
    ]);
    harness.tx.organization.findMany.mockResolvedValue([{ id: 'int-1', name: 'Integrador Sul' }]);

    const rows = await listOpenDisputesForManager(buildSession('GESTOR'));
    expect(rows[0]).toMatchObject({ id: DISPUTE_ID, integratorName: 'Integrador Sul', lineAmount: 100 });

    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID,
      status: 'ABERTA',
      managerId: 'org-1',
      organizationId: 'int-1',
    });
    harness.tx.closingReportDispute.update.mockResolvedValue({ id: DISPUTE_ID, status: 'CONFIRMADA' });

    const resolved = await resolveClosingDispute(buildSession('GESTOR'), {
      disputeId: DISPUTE_ID,
      decision: 'CONFIRMADA',
      note: 'Cobrança validada.',
    });
    expect(resolved.status).toBe('CONFIRMADA');
  });

  it('recusa resolução por gestor de outra carteira', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID,
      status: 'ABERTA',
      managerId: 'outro-gestor',
      organizationId: 'int-1',
    });

    await expect(
      resolveClosingDispute(buildSession('GESTOR'), {
        disputeId: DISPUTE_ID,
        decision: 'CANCELADA',
        note: 'Tentativa indevida.',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
