import { beforeEach, describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';

const mocks = vi.hoisted(() => {
  const tx = {
    legalDocumentVersion: { findMany: vi.fn() },
    acceptance: { findMany: vi.fn() },
    organization: { findUnique: vi.fn() },
    notificationRecipient: { count: vi.fn().mockResolvedValue(0) },
  };
  return {
    tx,
    executeTenantTransaction: vi.fn(
      async (_session: Session, _permission: string, callback: (txArg: unknown) => Promise<unknown>) => callback(tx),
    ),
    assertAuthorized: vi.fn(),
    markAcceptancesVerifiedInRequest: vi.fn(),
  };
});

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));
vi.mock('@/server/authorize', () => ({ assertAuthorized: mocks.assertAuthorized }));
vi.mock('@/server/request-acceptance-cache', () => ({
  markAcceptancesVerifiedInRequest: mocks.markAcceptancesVerifiedInRequest,
}));

import { loadPainelBootstrap } from './painel-bootstrap-service';

const VERSION_ID = 'aaaaaaaa-1111-4111-8111-111111111111';

function buildSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    userId: 'user-1',
    organizationId: 'org-1',
    role,
    scope: scopeFromRole(role),
    email: 'user@khroma.test',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('loadPainelBootstrap', () => {
  it('retorna aceites pendentes e pula cabeçalho de organization para INTEGRADOR pendente', async () => {
    mocks.tx.organization.findUnique.mockResolvedValueOnce({ name: 'Org Alfa', isDistributor: false, managerId: null });
    mocks.tx.legalDocumentVersion.findMany
      .mockResolvedValueOnce([{ id: VERSION_ID }])
      .mockResolvedValueOnce([
        { id: VERSION_ID, version: '1.0', content: 'Termos', document: { type: 'TERMOS_DE_USO', title: 'Termos' } },
      ]);
    mocks.tx.acceptance.findMany.mockResolvedValueOnce([]);

    const result = await loadPainelBootstrap(buildSession('INTEGRADOR'));

    expect(result.organization).toBeNull();
    expect(result.pendingAcceptances).toHaveLength(1);
    expect(mocks.executeTenantTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.tx.organization.findUnique).toHaveBeenCalledWith({
      where: { id: 'org-1' },
      select: { name: true, isDistributor: true, managerId: true },
    });
    expect(mocks.markAcceptancesVerifiedInRequest).not.toHaveBeenCalled();
  });

  it('retorna organization em query única e marca cache quando INTEGRADOR está em dia', async () => {
    mocks.tx.organization.findUnique.mockResolvedValueOnce({ name: 'Org Alfa', isDistributor: false, managerId: null });
    mocks.tx.legalDocumentVersion.findMany.mockResolvedValueOnce([{ id: VERSION_ID }]);
    mocks.tx.acceptance.findMany.mockResolvedValueOnce([{ versionId: VERSION_ID }]);

    const result = await loadPainelBootstrap(buildSession('INTEGRADOR'));

    expect(result.pendingAcceptances).toEqual([]);
    expect(result.organization).toEqual({ name: 'Org Alfa', isDistributor: false });
    expect(mocks.tx.organization.findUnique).toHaveBeenCalledTimes(1);
    expect(mocks.markAcceptancesVerifiedInRequest).toHaveBeenCalledTimes(1);
  });

  it('checa política interna do SUPORTE e retorna organization quando não há pendências', async () => {
    mocks.tx.legalDocumentVersion.findMany.mockResolvedValueOnce([]);
    mocks.tx.organization.findUnique.mockResolvedValueOnce({ name: 'KHROMA', isDistributor: true });

    const result = await loadPainelBootstrap(buildSession('SUPORTE'));

    expect(result.pendingAcceptances).toEqual([]);
    expect(result.organization).toEqual({ name: 'KHROMA', isDistributor: true });
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'compliance:accept');
    expect(mocks.markAcceptancesVerifiedInRequest).toHaveBeenCalledTimes(1);
  });

  it('pula checagem de aceites para ESTOQUISTA e valida organization:read', async () => {
    mocks.tx.organization.findUnique.mockResolvedValueOnce({ name: 'KHROMA', isDistributor: true });

    const result = await loadPainelBootstrap(buildSession('ESTOQUISTA'));

    expect(result.pendingAcceptances).toEqual([]);
    expect(result.organization).toEqual({ name: 'KHROMA', isDistributor: true });
    expect(mocks.assertAuthorized).toHaveBeenCalledWith(expect.any(Object), 'organization:read');
    expect(mocks.tx.legalDocumentVersion.findMany).not.toHaveBeenCalled();
  });
});
