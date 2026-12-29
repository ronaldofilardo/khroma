import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';

const mocks = vi.hoisted(() => ({
  executeTenantTransaction: vi.fn(),
  createPasswordHash: vi.fn().mockResolvedValue('hashed-password'),
  recordAudit: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: mocks.executeTenantTransaction,
}));

vi.mock('@/server/password', () => ({
  createPasswordHash: mocks.createPasswordHash,
}));

vi.mock('@/server/audit', () => ({
  recordAudit: mocks.recordAudit,
}));

import { createProcessorUser } from './processor-user-service';

const SUPPORT_SESSION: Session = {
  sessionId: '00000000-0000-4000-8000-000000000010',
  userId: '00000000-0000-4000-8000-000000000011',
  organizationId: '00000000-0000-4000-8000-000000000012',
  role: 'SUPORTE',
  scope: 'SUPORTE',
  email: 'suporte@khroma.test',
  expiresAt: new Date(Date.now() + 3_600_000),
};

describe('createProcessorUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejeita criação por perfil que não é SUPORTE', async () => {
    const gestorSession: Session = { ...SUPPORT_SESSION, role: 'GESTOR', scope: 'GESTOR' };
    await expect(
      createProcessorUser(gestorSession, {
        organizationName: 'XEQMATE',
        fullName: 'Operador',
        email: 'op@xeqmate.test',
        password: 'SenhaSegura1234!',
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('rejeita senha com menos de 12 caracteres', async () => {
    await expect(
      createProcessorUser(SUPPORT_SESSION, {
        organizationName: 'XEQMATE',
        fullName: 'Operador',
        email: 'op@xeqmate.test',
        password: 'curta',
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('cria organização PARCEIRA e usuário PROCESSADOR auditado', async () => {
    const tx = {
      organization: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'org-xeq', name: 'XEQMATE' }),
      },
      user: {
        create: vi.fn().mockResolvedValue({
          id: 'usr-xeq',
          fullName: 'Operador XEQMATE',
          email: 'op@xeqmate.test',
          status: 'ACTIVE',
          lastLoginAt: null,
        }),
      },
    };
    mocks.executeTenantTransaction.mockImplementation(async (_s, _p, cb) => cb(tx, SUPPORT_SESSION));

    const created = await createProcessorUser(SUPPORT_SESSION, {
      organizationName: 'XEQMATE',
      fullName: 'Operador XEQMATE',
      email: 'OP@XEQMATE.TEST',
      password: 'SenhaSegura1234!',
    });

    expect(created).toEqual({
      id: 'usr-xeq',
      fullName: 'Operador XEQMATE',
      email: 'op@xeqmate.test',
      status: 'ACTIVE',
      organizationName: 'XEQMATE',
      lastLoginAt: null,
    });
    expect(tx.organization.create).toHaveBeenCalledTimes(1);
    expect(mocks.recordAudit).toHaveBeenCalledTimes(1);
  });
});
