import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  distributionLine: { findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  distributionRun: { update: vi.fn() },
};

const mocks = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('./distribution-scope-guard', () => ({ assertSupportScope: vi.fn() }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { markDistributionLinePaid } from './distribution-line-payment-service';

const lineId = '11111111-1111-4111-8111-111111111111';
const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('markDistributionLinePaid', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.distributionLine.update.mockResolvedValue({ id: lineId, status: 'PAGO' });
    mockTx.distributionRun.update.mockResolvedValue({});
  });

  it('valida payload e ausência da linha', async () => {
    await expect(markDistributionLinePaid(session, { lineId: 'bad' })).rejects.toThrow(ValidationError);
    mockTx.distributionLine.findUnique.mockResolvedValueOnce(null);
    await expect(markDistributionLinePaid(session, { lineId })).rejects.toThrow(NotFoundError);
  });

  it('bloqueia linha sem NF validada ou já paga', async () => {
    mockTx.distributionLine.findUnique.mockResolvedValueOnce({
      id: lineId, runId: 'r-1', actor: 'GESTOR', status: 'PREVISTO', invoiceStatus: 'PENDENTE', paidAt: null,
    });
    await expect(markDistributionLinePaid(session, { lineId })).rejects.toThrow(ConflictError);
  });

  it('paga linha e atualiza lote para PAGO ou PREVISTO conforme irmãs', async () => {
    mockTx.distributionLine.findUnique.mockResolvedValue({
      id: lineId, runId: 'r-1', actor: 'KHROMA', status: 'PREVISTO', invoiceStatus: 'APROVADA', paidAt: null,
    });
    mockTx.distributionLine.findMany.mockResolvedValueOnce([{ status: 'PAGO' }]);
    await markDistributionLinePaid(session, { lineId });
    expect(mockTx.distributionRun.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'PAGO', paidAt: expect.any(Date) }) }),
    );

    mockTx.distributionLine.findMany.mockResolvedValueOnce([{ status: 'PAGO' }, { status: 'PREVISTO' }]);
    await markDistributionLinePaid(session, { lineId });
    expect(mocks.recordAudit).toHaveBeenCalledTimes(2);
  });
});
