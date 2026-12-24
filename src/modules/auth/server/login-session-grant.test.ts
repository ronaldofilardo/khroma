import { describe, expect, it, vi } from 'vitest';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { grantLoginSession } from './login-session-grant';

vi.mock('@/server/session-token', () => ({
  createSessionToken: vi.fn().mockReturnValue({ token: 'tok-raw', tokenHash: 'tok-hash' }),
  sessionExpiry: vi.fn().mockReturnValue(new Date('2026-12-25T12:00:00Z')),
}));

describe('grantLoginSession', () => {
  it('cria sessão, reseta lockout, registra sucesso e retorna token', async () => {
    const expiresAt = new Date('2026-12-25T12:00:00Z');
    const mockTx = {
      session: { create: vi.fn().mockResolvedValue({ id: 'sess-1', expiresAt }) },
      user: { update: vi.fn().mockResolvedValue({}) },
      loginAttempt: { create: vi.fn().mockResolvedValue({}) },
    } as unknown as TenantTransaction;

    const user = { id: 'usr-1', email: 'a@khroma.com', role: 'SUPORTE' as const, organizationId: 'org-1' };
    const result = await grantLoginSession(mockTx, user, {
      email: 'a@khroma.com',
      clientIp: '1.2.3.4',
      userAgent: 'TestAgent',
      now: new Date('2026-12-24T12:00:00Z'),
    });

    expect(result.token).toBe('tok-raw');
    expect(result.record).toEqual({ id: 'sess-1', expiresAt, user });
    expect(mockTx.session.create).toHaveBeenCalledTimes(1);
    expect(mockTx.user.update).toHaveBeenCalledTimes(1);
    expect(mockTx.loginAttempt.create).toHaveBeenCalledWith({
      data: { userId: 'usr-1', email: 'a@khroma.com', succeeded: true, ipAddress: '1.2.3.4' },
    });
  });
});
