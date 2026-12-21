import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError } from '@/server/errors';

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const MANAGER_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_MANAGER_ID = '33333333-3333-4333-8333-333333333333';

const mocks = vi.hoisted(() => ({
  orgFindUnique: vi.fn(),
  userUpdateMany: vi.fn(),
  sessionUpdateMany: vi.fn(),
  auditCreate: vi.fn(),
  notifyAccountStatusChanged: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(async (_session, _perm, cb) =>
    cb({
      organization: { findUnique: mocks.orgFindUnique },
      user: { updateMany: mocks.userUpdateMany },
      session: { updateMany: mocks.sessionUpdateMany },
      auditLog: { create: mocks.auditCreate },
    }),
  ),
}));
vi.mock('./hierarchy-notification-hooks', () => ({
  notifyAccountStatusChanged: mocks.notifyAccountStatusChanged,
}));

import { toggleActorStatus } from './actor-status-service';

const makeSession = (role: Session['role'], scope: Session['scope'], organizationId: string): Session => ({
  sessionId: 'sess-1',
  userId: 'actor-1',
  email: 'actor@khroma.test',
  role,
  scope,
  organizationId,
  expiresAt: new Date('2027-01-01T00:00:00Z'),
});

const gestorSession = makeSession('GESTOR', 'GESTOR', MANAGER_ID);
const integratorSession = makeSession('INTEGRADOR', 'INTEGRADOR', ORG_ID);

const makeOrg = (overrides: Record<string, unknown> = {}) => ({
  id: ORG_ID,
  kind: 'PARCEIRA',
  managerId: MANAGER_ID,
  inCustody: false,
  deletedAt: null,
  users: [
    { id: 'u-int', role: 'INTEGRADOR', status: 'ACTIVE' },
    { id: 'u-dep', role: 'FUNCIONARIO', status: 'DEPARTED' },
  ],
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('toggleActorStatus', () => {
  it('bloqueia INTEGRADOR de alternar status da organização', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg({ managerId: null }));
    await expect(toggleActorStatus(integratorSession, { organizationId: ORG_ID })).rejects.toThrow(ForbiddenError);
    expect(mocks.userUpdateMany).not.toHaveBeenCalled();
  });

  it('bloqueia GESTOR fora da própria carteira', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg({ managerId: OTHER_MANAGER_ID }));
    await expect(toggleActorStatus(gestorSession, { organizationId: ORG_ID })).rejects.toThrow(ForbiddenError);
    expect(mocks.userUpdateMany).not.toHaveBeenCalled();
  });

  it('bloqueia organização em custódia', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg({ inCustody: true }));
    await expect(toggleActorStatus(gestorSession, { organizationId: ORG_ID })).rejects.toThrow(ConflictError);
    expect(mocks.userUpdateMany).not.toHaveBeenCalled();
  });

  it('bloqueia organização com apenas usuários DEPARTED', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg({ users: [{ id: 'u-dep', role: 'INTEGRADOR', status: 'DEPARTED' }] }));
    await expect(toggleActorStatus(gestorSession, { organizationId: ORG_ID })).rejects.toThrow(ConflictError);
    expect(mocks.auditCreate).not.toHaveBeenCalled();
  });

  it('lança ForbiddenError e não grava AuditLog quando updateMany retorna 0 linhas', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg());
    mocks.userUpdateMany.mockResolvedValue({ count: 0 });
    await expect(toggleActorStatus(gestorSession, { organizationId: ORG_ID })).rejects.toThrow(ForbiddenError);
    expect(mocks.sessionUpdateMany).not.toHaveBeenCalled();
    expect(mocks.auditCreate).not.toHaveBeenCalled();
  });

  it('suspende apenas usuários ACTIVE/SUSPENDED, revoga sessões e grava AuditLog', async () => {
    mocks.orgFindUnique.mockResolvedValue(makeOrg());
    mocks.userUpdateMany.mockResolvedValue({ count: 1 });
    mocks.sessionUpdateMany.mockResolvedValue({ count: 2 });
    const result = await toggleActorStatus(gestorSession, { organizationId: ORG_ID });
    expect(result).toEqual({ id: ORG_ID, status: 'SUSPENDED' });
    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: {
        organizationId: ORG_ID,
        deletedAt: null,
        status: { in: ['ACTIVE', 'SUSPENDED'] },
        role: { in: ['INTEGRADOR', 'FUNCIONARIO'] },
      },
      data: { status: 'SUSPENDED' },
    });
    expect(mocks.sessionUpdateMany).toHaveBeenCalledWith({
      where: { userId: { in: ['u-int'] }, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(mocks.auditCreate).toHaveBeenCalledTimes(1);
  });
});
