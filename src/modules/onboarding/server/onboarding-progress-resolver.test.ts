import { describe, expect, it, vi } from 'vitest';
import { scopeFromRole, type Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveAutoCompletedSteps } from './onboarding-progress-resolver';

function makeSession(role: Session['role']): Session {
  return {
    sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
    role, scope: scopeFromRole(role), email: 'user@khroma.app',
    expiresAt: new Date('2027-01-01T00:00:00.000Z'),
  };
}

describe('resolveAutoCompletedSteps', () => {
  it('detecta etapas concluídas do SUPORTE pelo estado real do banco', async () => {
    const tx = {
      product: { count: vi.fn().mockResolvedValue(2) },
      licensePrice: { count: vi.fn().mockResolvedValue(1) },
      organization: { count: vi.fn().mockResolvedValue(0) },
    };
    const steps = await resolveAutoCompletedSteps(tx as unknown as TenantTransaction, makeSession('SUPORTE'));
    expect(steps).toEqual(['CATALOG', 'LICENSES']);
  });

  it('detecta etapas concluídas do INTEGRADOR (termos, Asaas conectado e 1º cliente)', async () => {
    const tx = {
      acceptance: { count: vi.fn().mockResolvedValue(1) },
      integratorAsaasAccount: { findUnique: vi.fn().mockResolvedValue({ status: 'CONNECTED' }) },
      organization: { findUnique: vi.fn().mockResolvedValue({ paymentFlow: 'DIRETO' }) },
      consumerAccount: { count: vi.fn().mockResolvedValue(3) },
    };
    const steps = await resolveAutoCompletedSteps(tx as unknown as TenantTransaction, makeSession('INTEGRADOR'));
    expect(steps).toEqual(['TERMS', 'BILLING', 'CONSUMERS']);
  });

  it('retorna lista vazia para papéis puramente manuais', async () => {
    const steps = await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('FUNCIONARIO'));
    expect(steps).toEqual([]);
  });
});
