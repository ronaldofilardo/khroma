import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@/server/session';
import type { TenantTransaction } from '@/server/tenant-transaction';
import { resolveAutoCompletedSteps } from './onboarding-progress-resolver';

function makeSession(role: Session['role']): Session {
  return {
    sessionId: 'sess-1',
    expiresAt: new Date('2099-01-01T00:00:00.000Z'),
    userId: 'user-1',
    organizationId: 'org-1',
    email: 'user@khroma.local',
    role,
    scope: role === 'SUPORTE' ? 'SUPORTE' : role === 'GESTOR' || role === 'COORDENADOR' ? 'GESTOR' : 'INTEGRADOR',
  };
}

describe('resolveAutoCompletedSteps extra', () => {
  it('retorna todas as etapas de SUPORTE quando populado e vazio quando tx não tem helpers', async () => {
    const fullTx = {
      product: { count: vi.fn().mockResolvedValue(2) },
      licensePrice: { count: vi.fn().mockResolvedValue(1) },
      organization: { count: vi.fn().mockResolvedValue(3) },
    } as unknown as TenantTransaction;
    expect(await resolveAutoCompletedSteps(fullTx, makeSession('SUPORTE'))).toEqual([
      'CATALOG',
      'LICENSES',
      'MANAGERS',
    ]);

    expect(await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('SUPORTE'))).toEqual([]);
  });

  it('retorna etapas de GESTOR e trata tx parcial sem acceptance/organization', async () => {
    const gestorTx = {
      acceptance: { count: vi.fn().mockResolvedValue(1) },
      organization: { count: vi.fn().mockResolvedValue(4) },
    } as unknown as TenantTransaction;
    expect(await resolveAutoCompletedSteps(gestorTx, makeSession('GESTOR'))).toEqual(['TERMS', 'INTEGRATORS']);
    expect(await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('GESTOR'))).toEqual([]);
  });

  it('retorna etapas de INTEGRADOR para Asaas conectado ou VIA_INTEGRADOR e trata tx vazio', async () => {
    const integratorTx = {
      acceptance: { count: vi.fn().mockResolvedValue(1) },
      integratorAsaasAccount: { findUnique: vi.fn().mockResolvedValue({ status: 'PENDING' }) },
      organization: { findUnique: vi.fn().mockResolvedValue({ paymentFlow: 'VIA_INTEGRADOR' }) },
      consumerAccount: { count: vi.fn().mockResolvedValue(2) },
    } as unknown as TenantTransaction;
    expect(await resolveAutoCompletedSteps(integratorTx, makeSession('INTEGRADOR'))).toEqual([
      'TERMS',
      'BILLING',
      'CONSUMERS',
    ]);
    expect(await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('INTEGRADOR'))).toEqual([]);
  });

  it('retorna lista vazia para outros perfis', async () => {
    expect(await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('FUNCIONARIO'))).toEqual([]);
    expect(await resolveAutoCompletedSteps({} as TenantTransaction, makeSession('ESTOQUISTA'))).toEqual([]);
  });
});
