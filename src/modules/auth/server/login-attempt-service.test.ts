import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { authenticateUser } from './login-attempt-service';

const matchMock = vi.hoisted(() => vi.fn());
const grantMock = vi.hoisted(() => vi.fn());

vi.mock('@/server/password', () => ({ matchesPassword: matchMock }));
vi.mock('@/lib/logger', () => ({ logger: { warn: vi.fn() } }));
vi.mock('./login-session-grant', () => ({ grantLoginSession: grantMock }));

const NOW = new Date('2026-12-24T12:00:00Z');

function createTx(user: unknown, freshUser: unknown = user) {
  return {
    $queryRaw: vi.fn().mockResolvedValue([]),
    user: {
      findFirst: vi.fn().mockResolvedValue(user),
      findUnique: vi.fn().mockResolvedValue(freshUser),
      update: vi.fn(),
    },
    loginAttempt: { create: vi.fn() },
  } as unknown as TenantTransaction;
}

const BASE_USER = {
  id: 'usr-1', email: 'a@khroma.com', role: 'SUPORTE', organizationId: 'org-1',
  passwordHash: 'hash', status: 'ACTIVE', failedLoginCount: 0, lockedUntil: null,
};

describe('authenticateUser', () => {
  it('retorna DENIED e registra tentativa quando e-mail não existe', async () => {
    const tx = createTx(null);
    const result = await authenticateUser(tx, 'x@khroma.com', 'pwd', '1.2.3.4', null, 'corr-1', NOW);
    expect(result).toEqual({ kind: 'DENIED' });
    expect(tx.loginAttempt.create).toHaveBeenCalledTimes(1);
  });

  it('retorna LOCKED quando conta está em lockout ativo', async () => {
    const lockedUser = { ...BASE_USER, lockedUntil: new Date('2026-12-24T12:10:00Z') };
    const result = await authenticateUser(createTx(lockedUser), 'a@khroma.com', 'pwd', '1.2.3.4', null, 'corr-2', NOW);
    expect(result.kind).toBe('LOCKED');
  });

  it('retorna DENIED e incrementa falha quando senha não confere', async () => {
    matchMock.mockResolvedValueOnce(false);
    const tx = createTx(BASE_USER);
    const result = await authenticateUser(tx, 'a@khroma.com', 'wrong', '1.2.3.4', null, 'corr-3', NOW);
    expect(result).toEqual({ kind: 'DENIED' });
    expect(tx.user.update).toHaveBeenCalledTimes(1);
    expect(tx.loginAttempt.create).toHaveBeenCalledTimes(1);
  });

  it('retorna DENIED quando usuário não está ACTIVE', async () => {
    matchMock.mockResolvedValueOnce(true);
    const tx = createTx({ ...BASE_USER, status: 'SUSPENDED' });
    const result = await authenticateUser(tx, 'a@khroma.com', 'ok', '1.2.3.4', null, 'corr-4', NOW);
    expect(result).toEqual({ kind: 'DENIED' });
  });

  it('retorna GRANTED quando credencial e status são válidos', async () => {
    matchMock.mockResolvedValueOnce(true);
    grantMock.mockResolvedValueOnce({ token: 'tok-1', record: { id: 'sess-1' } });
    const result = await authenticateUser(createTx(BASE_USER), 'a@khroma.com', 'ok', '1.2.3.4', 'UA', 'corr-5', NOW);
    expect(result).toEqual({ kind: 'GRANTED', token: 'tok-1', record: { id: 'sess-1' } });
  });
});
