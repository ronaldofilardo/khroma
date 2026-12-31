import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError } from '@/server/errors';

const mockTx = {
  $queryRaw: vi.fn(),
  $executeRaw: vi.fn(),
  auditLog: { create: vi.fn() },
};

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session: Session, _perm: string, cb: (tx: typeof mockTx) => unknown) => cb(mockTx)),
}));
vi.mock('@/server/audit', () => ({ recordAudit: vi.fn() }));

import {
  listGestorDistributionInvoices,
  submitGestorDistributionInvoice,
} from './gestor-distribution-invoice-service';

const GESTOR_SESSION: Session = {
  sessionId: 'sess-1', userId: 'u-1', organizationId: '11111111-1111-4111-8111-111111111111',
  role: 'GESTOR', scope: 'GESTOR', email: 'g@khroma.test', expiresAt: new Date('2099-01-01T00:00:00Z'),
};

describe('gestor-distribution-invoice-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista NFs enviadas pelo gestor', async () => {
    const createdAt = new Date('2026-12-20T10:00:00Z');
    mockTx.$queryRaw.mockResolvedValueOnce([
      { id: 'inv-1', period: '2026-12', invoiceNumber: 'NF-123', invoiceAmount: 1500.5, validatedAt: null, createdAt },
    ]);

    const rows = await listGestorDistributionInvoices(GESTOR_SESSION);
    expect(rows).toEqual([
      { id: 'inv-1', period: '2026-12', invoiceNumber: 'NF-123', invoiceAmount: 1500.5, validatedAt: null, createdAt: createdAt.toISOString() },
    ]);
  });

  it('envia nova NF de repasse quando não há duplicidade', async () => {
    mockTx.$queryRaw.mockResolvedValueOnce([]);
    mockTx.$executeRaw.mockResolvedValueOnce(1);

    const created = await submitGestorDistributionInvoice(GESTOR_SESSION, {
      period: '2026-12', invoiceNumber: 'NF-999', invoiceAmount: '1.250,50',
    });
    expect(created.id).toBeTruthy();
    expect(mockTx.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it('rejeita NF duplicada no mesmo período com ConflictError', async () => {
    mockTx.$queryRaw.mockResolvedValueOnce([{ id: 'existing-1' }]);

    await expect(
      submitGestorDistributionInvoice(GESTOR_SESSION, {
        period: '2026-12', invoiceNumber: 'NF-999', invoiceAmount: 100,
      }),
    ).rejects.toThrow(ConflictError);
  });

  it('bloqueia acesso fora do perfil GESTOR', async () => {
    await expect(
      listGestorDistributionInvoices({ ...GESTOR_SESSION, role: 'SUPORTE', scope: 'SUPORTE' }),
    ).rejects.toThrow(ForbiddenError);
  });
});
