import { describe, it, expect, vi, beforeEach } from 'vitest';
import { simulateSignalAction } from './signal-simulator-action';
import { authenticateRequest } from '@/server/authenticate';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import type { Session, UserRole } from '@/server/session';

vi.mock('@/server/authenticate', () => ({
  authenticateRequest: vi.fn(),
}));

vi.mock('@/server/tenant-transaction', () => ({
  executeTenantTransaction: vi.fn(),
}));

function buildSession(role: UserRole): Session {
  return {
    sessionId: 'sess-01',
    userId: 'user-01',
    organizationId: 'org-01',
    role,
    scope: role === 'ESTOQUISTA' ? 'SUPORTE' : (role === 'COORDENADOR' ? 'GESTOR' : (role === 'FUNCIONARIO' ? 'INTEGRADOR' : role)),
    email: 'user@khroma.com',
    expiresAt: new Date(Date.now() + 3600000),
  };
}

describe('simulateSignalAction RBAC & Tenant Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(['INTEGRADOR', 'ESTOQUISTA', 'COORDENADOR', 'FUNCIONARIO'] as const)(
    'rejeita %s antes de abrir transação com RLS',
    async (role) => {
      vi.mocked(authenticateRequest).mockResolvedValue(buildSession(role));
      const formData = new FormData();
      formData.set('serialNumber', 'TOT-001');

      const result = await simulateSignalAction({ ok: false, message: '' }, formData);

      expect(result.ok).toBe(false);
      expect(result.message).toContain('Ação não autorizada');
      expect(executeTenantTransaction).not.toHaveBeenCalled();
    },
  );

  it('traduz erro técnico inesperado para mensagem amigável', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue(buildSession('SUPORTE'));
    vi.mocked(executeTenantTransaction).mockRejectedValue(new Error('raw db timeout'));
    const formData = new FormData();
    formData.set('serialNumber', 'TOT-001');

    const result = await simulateSignalAction({ ok: false, message: '' }, formData);

    expect(result.ok).toBe(false);
    expect(result.message).toBe('Não foi possível concluir a operação. Tente novamente.');
  });
});
