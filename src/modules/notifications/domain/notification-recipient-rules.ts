import { getNotificationSpec } from './notification-catalog-rules';
import type { NotificationRole, NotificationType } from './notification-types';

/**
 * Filtra papéis elegíveis cruzando o catálogo com a matriz RBAC real (injetada para manter R-05).
 * ESTOQUISTA nunca consta no catálogo; PENDENCIA exige permissão de execução.
 */
export function resolveEligibleRoles(
  type: NotificationType,
  hasPermission: (candidateRole: NotificationRole, permission: string) => boolean,
  candidateRoles?: readonly NotificationRole[],
): readonly NotificationRole[] {
  const spec = getNotificationSpec(type);
  const pool = candidateRoles
    ? spec.allowedRoles.filter((role) => candidateRoles.includes(role))
    : spec.allowedRoles;

  return pool.filter((role) => hasPermission(role, spec.requiredPermission));
}
