import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';

export type IntegratorTargetOrg = {
  readonly id: string;
  readonly kind: string;
  readonly deletedAt: Date | null;
  readonly managerId: string | null;
  readonly users: readonly { readonly role: string }[];
};

/** Garante que o alvo de `updateIntegrator` é uma org Integrador ativa e sem ciclo de hierarquia. */
export function assertValidIntegratorTarget(
  session: Session,
  org: IntegratorTargetOrg | null,
): asserts org is IntegratorTargetOrg {
  if (org === null || org.deletedAt !== null) {
    throw new NotFoundError('Integrador não encontrado.');
  }
  if (org.kind !== 'PARCEIRA') {
    throw new ValidationError('Organização alvo deve ser do tipo parceira.');
  }
  if (session.role === 'GESTOR' && org.id === session.organizationId) {
    throw new ForbiddenError('Gestor não pode editar a própria organização como integrador.');
  }
  const hasGestor = org.users.some((user) => user.role === 'GESTOR');
  const hasIntegrator = org.users.some((user) => user.role === 'INTEGRADOR');
  if (hasGestor || !hasIntegrator) {
    throw new ValidationError('Organização alvo não é um integrador válido.');
  }
}

/** Impede auto-referência (`managerId === orgId`) na vinculação hierárquica. */
export function assertNoManagerCycle(orgId: string, resolvedManagerId: string | null): void {
  if (resolvedManagerId !== null && resolvedManagerId === orgId) {
    throw new ConflictError('Uma organização não pode ser gestora de si mesma.');
  }
}
