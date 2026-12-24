import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';

const mockTx = {
  distributionLine: { findUnique: vi.fn(), update: vi.fn() },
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

import { validateDistributionLineInvoice } from './distribution-line-invoice-service';

const lineId = '11111111-1111-4111-8111-111111111111';
const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 's@khroma.local', role: 'SUPORTE', scope: 'SUPORTE',
};

describe('validateDistributionLineInvoice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.distributionLine.update.mockResolvedValue({
      id: lineId, invoiceNumber: 'NF-123', invoiceStatus: 'NF_VALIDADA',
    });
  });

  it('valida payload e ausência da linha', async () => {
    await expect(validateDistributionLineInvoice(session, { lineId: 'bad' })).rejects.toThrow(ValidationError);
    mockTx.distributionLine.findUnique.mockResolvedValueOnce(null);
    await expect(
      validateDistributionLineInvoice(session, { lineId, invoiceNumber: 'NF-123' }),
    ).rejects.toThrow(NotFoundError);
  });

  it('bloqueia linha dispensada de NF e valida linha de GESTOR', async () => {
    mockTx.distributionLine.findUnique.mockResolvedValueOnce({
      id: lineId, runId: 'r-1', actor: 'KHROMA', invoiceNumber: null, invoiceStatus: 'NAO_APLICAVEL',
    });
    await expect(
      validateDistributionLineInvoice(session, { lineId, invoiceNumber: 'NF-123' }),
    ).rejects.toThrow(ConflictError);

    mockTx.distributionLine.findUnique.mockResolvedValueOnce({
      id: lineId, runId: 'r-1', actor: 'GESTOR', invoiceNumber: null, invoiceStatus: 'PENDENTE',
    });
    const res = await validateDistributionLineInvoice(session, { lineId, invoiceNumber: 'NF-123' });
    expect(res.invoiceStatus).toBe('NF_VALIDADA');
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);
  });
});
