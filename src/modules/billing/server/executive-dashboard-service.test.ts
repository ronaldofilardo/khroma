import { describe, expect, it } from 'vitest';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { getExecutiveDashboardData } from './executive-dashboard-service';

function makeSession(role: Session['role'], scope: Session['scope']): Session {
  return {
    userId: '00000000-0000-0000-0000-000000000001',
    organizationId: '00000000-0000-0000-0000-000000000002',
    role,
    scope,
    email: 'test@khroma.local',
    sessionId: '00000000-0000-0000-0000-000000000003',
  } as Session;
}

describe('getExecutiveDashboardData RBAC', () => {
  it.each([
    ['ESTOQUISTA', 'SUPORTE'],
    ['GESTOR', 'GESTOR'],
    ['INTEGRADOR', 'INTEGRADOR'],
    ['FUNCIONARIO', 'INTEGRADOR'],
    ['COORDENADOR', 'GESTOR'],
  ] as const)('rejects role %s (scope %s) with ForbiddenError', async (role, scope) => {
    await expect(
      getExecutiveDashboardData(makeSession(role, scope), '2026-12'),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
