import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';

const mocks = vi.hoisted(() => ({
  reportFindUnique: vi.fn(),
  reportUpdate: vi.fn(),
  disputeCount: vi.fn(),
  complementCount: vi.fn(),
  releaseIntegratorBlocksIfCurrent: vi.fn().mockResolvedValue(1),
  recordAudit: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/modules/billing/server/integrator-block-release', () => ({
  releaseIntegratorBlocksIfCurrent: mocks.releaseIntegratorBlocksIfCurrent,
}));
vi.mock('@/server/audit', () => ({
  recordAudit: mocks.recordAudit,
}));

import { trySettleResolvedClosingReport } from './closing-resolution-settle';

const NOW = new Date('2026-12-21T12:00:00.000Z');
const tx = {
  closingReport: { findUnique: mocks.reportFindUnique, update: mocks.reportUpdate },
  closingReportDispute: { count: mocks.disputeCount },
  closingComplementCharge: { count: mocks.complementCount },
} as unknown as TenantTransaction;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('trySettleResolvedClosingReport', () => {
  it('retorna false imediatamente quando reportStatus não é AGUARDANDO_RESOLUCAO', async () => {
    const settled = await trySettleResolvedClosingReport(tx, {
      reportId: 'rep-1', reportStatus: 'AGUARDANDO_PAGAMENTO', now: NOW, actorId: null,
    });
    expect(settled).toBe(false);
    expect(mocks.reportFindUnique).not.toHaveBeenCalled();
  });

  it('retorna false quando ainda restam disputas ABERTA', async () => {
    mocks.reportFindUnique.mockResolvedValue({ id: 'rep-1', organizationId: 'org-1', status: 'AGUARDANDO_RESOLUCAO' });
    mocks.disputeCount.mockResolvedValueOnce(1).mockResolvedValueOnce(0);
    mocks.complementCount.mockResolvedValueOnce(0);
    const settled = await trySettleResolvedClosingReport(tx, {
      reportId: 'rep-1', now: NOW, actorId: null,
    });
    expect(settled).toBe(false);
    expect(mocks.reportUpdate).not.toHaveBeenCalled();
  });

  it('retorna false quando ainda há complementar aberto', async () => {
    mocks.reportFindUnique.mockResolvedValue({ id: 'rep-1', organizationId: 'org-1', status: 'AGUARDANDO_RESOLUCAO' });
    mocks.disputeCount.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
    mocks.complementCount.mockResolvedValueOnce(1);
    const settled = await trySettleResolvedClosingReport(tx, {
      reportId: 'rep-1', now: NOW, actorId: 'user-1',
    });
    expect(settled).toBe(false);
    expect(mocks.reportUpdate).not.toHaveBeenCalled();
  });

  it('quita fechamento zerado, libera bloqueios e audita quando tudo foi resolvido', async () => {
    mocks.reportFindUnique.mockResolvedValue({ id: 'rep-1', organizationId: 'org-1', status: 'AGUARDANDO_RESOLUCAO' });
    mocks.disputeCount.mockResolvedValueOnce(0).mockResolvedValueOnce(0);
    mocks.complementCount.mockResolvedValueOnce(0);
    mocks.reportUpdate.mockResolvedValue({ id: 'rep-1', status: 'QUITADO' });

    const settled = await trySettleResolvedClosingReport(tx, {
      reportId: 'rep-1', now: NOW, actorId: 'user-1',
    });
    expect(settled).toBe(true);
    expect(mocks.reportUpdate).toHaveBeenCalledWith({
      where: { id: 'rep-1', status: 'AGUARDANDO_RESOLUCAO' },
      data: { status: 'QUITADO', paidAt: NOW, heldAmount: 0 },
    });
    expect(mocks.releaseIntegratorBlocksIfCurrent).toHaveBeenCalledTimes(1);
    expect(mocks.recordAudit).toHaveBeenCalledWith(
      tx, 'user-1', 'org-1', expect.objectContaining({ action: 'QUIT_RESOLVED_CLOSING_REPORT' }),
    );
  });
});
