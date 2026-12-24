import { describe, expect, it, vi } from 'vitest';
import { placeIntegratorInCustody } from './integrator-custody-service';
import type { Session } from '@/server/session';

const INTEGRATOR_ID = '11111111-1111-4111-8111-111111111111';

function buildRoleSession(role: 'SUPORTE' | 'GESTOR' | 'INTEGRADOR'): Session {
  return {
    sessionId: 'sess-1',
    userId: 'actor-1',
    organizationId: 'org-1',
    role,
    scope: role,
    email: 'actor@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

let activeMockTx: unknown = null;

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn((_session, _perm, callback: (tx: unknown) => unknown) =>
    callback(activeMockTx),
  ),
}));

describe('placeIntegratorInCustody', () => {
  it('desliga acessos, revoga sessões, seta custódia sem gestor e audita', async () => {
    const mockTx = {
      $queryRaw: vi.fn().mockResolvedValue([
        { id: INTEGRATOR_ID, manager_id: 'mgr-1', in_custody: false },
      ]),
      user: {
        findMany: vi.fn()
          .mockResolvedValueOnce([{ role: 'INTEGRADOR' }])
          .mockResolvedValueOnce([{ id: 'usr-1' }]),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      session: { updateMany: vi.fn().mockResolvedValue({ count: 2 }) },
      organization: {
        count: vi.fn().mockResolvedValue(0),
        update: vi.fn().mockResolvedValue({ id: INTEGRATOR_ID, inCustody: true }),
      },
      auditLog: { create: vi.fn().mockResolvedValue({ id: 'log-1' }) },
    };
    activeMockTx = mockTx;

    const result = await placeIntegratorInCustody(buildRoleSession('SUPORTE'), {
      integratorOrganizationId: INTEGRATOR_ID,
      reason: 'Integrador deixou a operação.',
    });

    expect(result).toEqual({ integratorOrganizationId: INTEGRATOR_ID, inCustody: true });
    expect(mockTx.user.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['usr-1'] } },
      data: { status: 'IN_CUSTODY' },
    });
    expect(mockTx.organization.update).toHaveBeenCalledWith({
      where: { id: INTEGRATOR_ID },
      data: { inCustody: true, managerId: null },
    });
    expect(mockTx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ action: 'PLACE_INTEGRATOR_IN_CUSTODY' }),
    });
  });

  it('recusa GESTOR e INTEGRADOR', async () => {
    await expect(
      placeIntegratorInCustody(buildRoleSession('GESTOR'), {
        integratorOrganizationId: INTEGRATOR_ID,
        reason: 'Tentativa não autorizada.',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    await expect(
      placeIntegratorInCustody(buildRoleSession('INTEGRADOR'), {
        integratorOrganizationId: INTEGRATOR_ID,
        reason: 'Tentativa não autorizada.',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
