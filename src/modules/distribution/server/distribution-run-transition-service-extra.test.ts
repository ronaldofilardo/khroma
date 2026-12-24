import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  distributionRun: { findUnique: vi.fn(), update: vi.fn() },
  distributionLine: { updateMany: vi.fn() },
};

const mocks = vi.hoisted(() => ({
  recordAudit: vi.fn(),
  isRecordNotFound: vi.fn(() => false),
}));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/persistence-errors', () => ({ isRecordNotFoundError: mocks.isRecordNotFound }));
vi.mock('./distribution-scope-guard', () => ({ assertSupportScope: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { markDistributionRunPaid, reconcileDistributionRun } from './distribution-run-transition-service';

const runId = '11111111-1111-4111-8111-111111111111';
const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('distribution-run-transition-service extra', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.distributionLine.updateMany.mockResolvedValue({ count: 1 });
  });

  it('valida payload e ausência do lote', async () => {
    await expect(markDistributionRunPaid(session, { runId: 'bad' })).rejects.toThrow(ValidationError);
    mockTx.distributionRun.findUnique.mockResolvedValueOnce(null);
    await expect(markDistributionRunPaid(session, { runId })).rejects.toThrow(NotFoundError);
  });

  it('trata conflito concorrente e concilia lote pago', async () => {
    mockTx.distributionRun.findUnique.mockResolvedValueOnce({
      id: runId, status: 'PREVISTO', period: '2026-12', productCode: 'P1', baseAmount: 100,
      paidAt: null, reconciledAt: null, lines: [{ id: 'l-1', actor: 'KHROMA', status: 'PAGO', invoiceStatus: 'APROVADA', amount: 100 }],
    });
    mocks.isRecordNotFound.mockReturnValueOnce(true);
    mockTx.distributionRun.update.mockRejectedValueOnce(new Error('not found'));
    await expect(markDistributionRunPaid(session, { runId })).rejects.toThrow(ConflictError);

    mockTx.distributionRun.findUnique.mockResolvedValueOnce({
      id: runId, status: 'PAGO', period: '2026-12', productCode: 'P1', baseAmount: 100,
      paidAt: new Date(), reconciledAt: null, lines: [],
    });
    mockTx.distributionRun.update.mockResolvedValueOnce({ status: 'CONCILIADO', paidAt: new Date(), reconciledAt: new Date() });
    expect(await reconcileDistributionRun(session, { runId })).toMatchObject({ status: 'CONCILIADO' });
  });
});
