import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import { setTeamMemberStatus } from './team-member-status-service';

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';

const { mockTx } = vi.hoisted(() => ({
  mockTx: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    session: { updateMany: vi.fn() },
    auditLog: { create: vi.fn() },
  },
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_s, _p, cb: (tx: unknown) => unknown) => cb(mockTx)),
}));

function makeSession(role: Session['role'], orgId = ORG_ID): Session {
  return {
    sessionId: 's-1', userId: 'actor-1', organizationId: orgId,
    role, scope: role === 'GESTOR' ? 'GESTOR' : role === 'INTEGRADOR' ? 'INTEGRADOR' : 'SUPORTE',
    email: 'a@khroma.com', expiresAt: new Date(),
  };
}

describe('setTeamMemberStatus', () => {
  it('GESTOR suspende COORDENADOR da própria org e revoga sessões', async () => {
    mockTx.user.findUnique.mockResolvedValue({
      id: TARGET_ID, role: 'COORDENADOR', status: 'ACTIVE', organizationId: ORG_ID, deletedAt: null,
    });
    mockTx.user.update.mockResolvedValue({
      id: TARGET_ID, role: 'COORDENADOR', status: 'SUSPENDED', organizationId: ORG_ID,
    });

    const result = await setTeamMemberStatus(makeSession('GESTOR'), { userId: TARGET_ID, status: 'SUSPENDED' });
    expect(result.status).toBe('SUSPENDED');
    expect(mockTx.session.updateMany).toHaveBeenCalled();
  });

  it('INTEGRADOR é bloqueado ao tentar alterar usuário de outra org', async () => {
    mockTx.user.findUnique.mockResolvedValue({
      id: TARGET_ID, role: 'FUNCIONARIO', status: 'ACTIVE', organizationId: 'other-org', deletedAt: null,
    });
    await expect(
      setTeamMemberStatus(makeSession('INTEGRADOR'), { userId: TARGET_ID, status: 'DEPARTED' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
