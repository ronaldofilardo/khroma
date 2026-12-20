import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const ensureAccessStateMock = vi.hoisted(() => vi.fn());
const txMock = vi.hoisted(() => ({
  charge: { findMany: vi.fn() },
  closingReport: { findMany: vi.fn() },
  closingComplementCharge: { findMany: vi.fn() },
  auditLog: { create: vi.fn() },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback) => callback(txMock)),
}));
vi.mock('@/modules/billing/server/access-state', () => ({
  ensureAccessState: ensureAccessStateMock,
}));

import { runManualAccessStateSync } from './access-state-manual-sync-service';

function makeSession(role: Session['role']): Session {
  return {
    sessionId: 's-1',
    userId: '11111111-1111-4111-8111-111111111111',
    organizationId: '22222222-2222-4222-8222-222222222222',
    role,
    scope: scopeFromRole(role),
    email: 'suporte@khroma.app',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  };
}

describe('runManualAccessStateSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    txMock.charge.findMany.mockResolvedValue([{ organizationId: 'org-a' }, { organizationId: 'org-b' }]);
    txMock.closingReport.findMany.mockResolvedValue([{ organizationId: 'org-a' }]);
    txMock.closingComplementCharge.findMany.mockResolvedValue([]);
    txMock.auditLog.create.mockResolvedValue({});
  });

  it('bloqueia papel INTEGRADOR com FORBIDDEN', async () => {
    await expect(runManualAccessStateSync(makeSession('INTEGRADOR'))).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
    expect(ensureAccessStateMock).not.toHaveBeenCalled();
  });

  it('processa organizações distintas deduplicadas e registra auditoria válida', async () => {
    const session = makeSession('SUPORTE');
    ensureAccessStateMock.mockResolvedValue(undefined);

    const summary = await runManualAccessStateSync(session);

    expect(summary).toEqual({ totalOrgs: 2, processed: 2, failed: 0 });
    expect(ensureAccessStateMock).toHaveBeenNthCalledWith(1, 'org-a');
    expect(ensureAccessStateMock).toHaveBeenNthCalledWith(2, 'org-b');
    expect(txMock.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'MANUAL_SYNC_ACCESS_STATE',
        entityType: 'AccessState',
        entityId: session.organizationId,
        after: { totalOrgs: 2, processed: 2, failed: 0 },
      }),
    });
  });

  it('isola erro em uma organização sem interromper as demais', async () => {
    ensureAccessStateMock
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(undefined);

    const summary = await runManualAccessStateSync(makeSession('SUPORTE'));

    expect(summary).toEqual({ totalOrgs: 2, processed: 1, failed: 1 });
  });
});
