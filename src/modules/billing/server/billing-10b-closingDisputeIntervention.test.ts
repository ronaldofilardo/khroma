import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { harness } from './billing-test-harness';
import { FROZEN_NOW, buildSession } from './billing-test-data';
import { resolveClosingDispute } from './closing-dispute-resolution-service';
import { listOpenDisputesForManager } from './closing-dispute-read-service';

const DISPUTE_ID = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';
const MANAGER_ID = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  harness.tx = harness.createTx();
  harness.permissions.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(FROZEN_NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('intervenção do SUPORTE em contestações', () => {
  it('SUPORTE lista todas as contestações abertas incluindo as de gestores', async () => {
    harness.tx.closingReportDispute.findMany.mockResolvedValue([
      {
        id: DISPUTE_ID,
        organizationId: INTEGRATOR_ID,
        managerId: MANAGER_ID,
        reason: 'Cobrança indevida',
        openedAt: FROZEN_NOW,
        report: { period: '2026-11' },
        line: { description: 'Licença X', amount: 100 },
      },
    ]);
    harness.tx.organization.findMany.mockResolvedValue([
      { id: INTEGRATOR_ID, name: 'Integrador Sul' },
      { id: MANAGER_ID, name: 'Gestor Regional' },
    ]);

    const rows = await listOpenDisputesForManager(buildSession('SUPORTE'));

    expect(rows[0]).toMatchObject({
      id: DISPUTE_ID,
      integratorName: 'Integrador Sul',
      managerId: MANAGER_ID,
      managerName: 'Gestor Regional',
    });
  });

  it('exige justificativa quando SUPORTE intervém em disputa de gestor e audita intervenção', async () => {
    harness.tx.closingReportDispute.findFirst.mockResolvedValue({
      id: DISPUTE_ID,
      status: 'ABERTA',
      managerId: MANAGER_ID,
      organizationId: INTEGRATOR_ID,
    });

    await expect(
      resolveClosingDispute(buildSession('SUPORTE'), { disputeId: DISPUTE_ID, decision: 'CANCELADA' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    harness.tx.closingReportDispute.update.mockResolvedValue({ id: DISPUTE_ID, status: 'CANCELADA' });
    await resolveClosingDispute(buildSession('SUPORTE'), {
      disputeId: DISPUTE_ID,
      decision: 'CANCELADA',
      note: 'Gestor ausente há 5 dias.',
    });

    expect(harness.tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        organizationId: INTEGRATOR_ID,
        after: { status: 'CANCELADA', intervenedForManagerId: MANAGER_ID },
      }),
    });
  });
});
