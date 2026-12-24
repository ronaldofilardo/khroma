import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { getOrganizationHeaderInfo, listActivePartners, listAuditLogs } from './hierarchy-summary-read-service';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    auditLog: { findMany: vi.fn() },
    organization: { findMany: vi.fn(), findUnique: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

const SUPORTE: Session = {
  sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
  role: 'SUPORTE', scope: 'SUPORTE', email: 's@khroma.com', expiresAt: new Date(),
};

describe('hierarchy-summary-read-service', () => {
  it('retorna logs, parceiros e header para SUPORTE', async () => {
    mockTx.auditLog.findMany.mockResolvedValueOnce([{ id: 'l-1' }]);
    mockTx.organization.findMany.mockResolvedValueOnce([{ id: 'o-2', name: 'P1', isDistributor: false }]);
    mockTx.organization.findUnique.mockResolvedValueOnce({ name: 'Khroma', isDistributor: false });

    expect(await listAuditLogs(SUPORTE)).toEqual([{ id: 'l-1' }]);
    expect(await listActivePartners(SUPORTE)).toEqual([{ id: 'o-2', name: 'P1', isDistributor: false }]);
    expect(await getOrganizationHeaderInfo(SUPORTE)).toEqual({ name: 'Khroma', isDistributor: false });
  });

  it('bloqueia auditLogs para perfil sem audit:read', async () => {
    const gestor: Session = { ...SUPORTE, role: 'GESTOR', scope: 'GESTOR' };
    await expect(listAuditLogs(gestor)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
