import { describe, expect, it } from 'vitest';
import { hasRolePermission } from '@/server/role-permissions';
import { assertIntegratorScope, assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { assertSupportScope as assertDistributionSupportScope } from '@/modules/distribution/server/distribution-scope-guard';
import { scopeFromRole, type Session, type UserRole } from '@/server/session';

function makeSession(role: UserRole): Session {
  return {
    sessionId: 's-1', userId: 'u-1', organizationId: 'org-1',
    role, scope: scopeFromRole(role), email: 'u@khroma.com', expiresAt: new Date(),
  };
}

describe('Fatia 2 — RBAC e guards por role', () => {
  it('isola escopos de Estoquista e Coordenador e limita o Coordenador à leitura regional', () => {
    expect(scopeFromRole('ESTOQUISTA')).toBe('ESTOQUISTA');
    expect(scopeFromRole('COORDENADOR')).toBe('COORDENADOR');
    expect(hasRolePermission('COORDENADOR', 'lead:read')).toBe(true);
    expect(hasRolePermission('COORDENADOR', 'lead:assign')).toBe(false);
    expect(hasRolePermission('COORDENADOR', 'organization:update')).toBe(false);
    expect(hasRolePermission('COORDENADOR', 'config:read')).toBe(false);
  });

  it('ESTOQUISTA tem equipment:catalog-min e não tem config:read', () => {
    expect(hasRolePermission('ESTOQUISTA', 'equipment:catalog-min')).toBe(true);
    expect(hasRolePermission('ESTOQUISTA', 'config:read')).toBe(false);
  });

  it('mantém ESTOQUISTA fora dos escopos administrativos', () => {
    expect(() => assertSupportScope(makeSession('ESTOQUISTA'))).toThrow();
    expect(() => assertDistributionSupportScope(makeSession('ESTOQUISTA'))).toThrow();
    expect(() => assertSupportScope(makeSession('SUPORTE'))).not.toThrow();
  });

  it('assertIntegratorScope bloqueia FUNCIONARIO mesmo com scope INTEGRADOR', () => {
    expect(() => assertIntegratorScope(makeSession('FUNCIONARIO'))).toThrow();
    expect(() => assertIntegratorScope(makeSession('INTEGRADOR'))).not.toThrow();
  });

  it('FUNCIONARIO não possui billing:read (D1)', () => {
    expect(hasRolePermission('FUNCIONARIO', 'billing:read')).toBe(false);
    expect(hasRolePermission('FUNCIONARIO', 'location:checkin')).toBe(true);
  });
});
