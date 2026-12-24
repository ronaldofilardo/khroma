import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ForbiddenError, NotFoundError } from '@/server/errors';

const mockTx = {
  installationLocation: { findFirst: vi.fn(), update: vi.fn() },
};

const mocks = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock('@/server/authorize', () => ({ assertAuthorized: vi.fn() }));
vi.mock('@/server/audit', () => ({ recordAudit: mocks.recordAudit }));
vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(
    async (_session: Session, _perm: string, callback: (tx: typeof mockTx) => Promise<unknown>) =>
      callback(mockTx),
  ),
}));

import { archiveInstallationLocation } from './location-archive-service';

const session: Session = {
  sessionId: 'sess-1',
  expiresAt: new Date('2099-01-01T00:00:00.000Z'),
  userId: 'u-1', organizationId: 'org-1', email: 'i@khroma.local', role: 'INTEGRADOR', scope: 'INTEGRADOR',
};

describe('archiveInstallationLocation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTx.installationLocation.update.mockResolvedValue({});
  });

  it('bloqueia escopo não autorizado e local inexistente', async () => {
    await expect(
      archiveInstallationLocation({ ...session, scope: 'GESTOR' }, 'loc-1'),
    ).rejects.toThrow(ForbiddenError);

    mockTx.installationLocation.findFirst.mockResolvedValueOnce(null);
    await expect(archiveInstallationLocation(session, 'loc-1')).rejects.toThrow(NotFoundError);
  });

  it('arquiva local e registra auditoria', async () => {
    mockTx.installationLocation.findFirst.mockResolvedValueOnce({
      id: 'loc-1', organizationId: 'org-1', name: 'Portaria',
    });
    expect(await archiveInstallationLocation(session, 'loc-1')).toEqual({ id: 'loc-1', archived: true });
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);
  });
});
