import type { Permission } from '@/server/permissions';
import { ForbiddenError } from '@/server/errors';
import type { Session } from '@/server/session';
import { hasRolePermission } from '@/server/role-permissions';

/**
 * RBAC no servidor (R-09). Proibido confiar em verificação da UI.
 * A matriz de permissões por papel vive em `role-permissions.ts`.
 */
export function assertAuthorized(session: Session, permission: Permission): void {
  if (!hasRolePermission(session.role, permission)) {
    throw new ForbiddenError(`Ação não autorizada para o papel ${session.role}.`);
  }
}
