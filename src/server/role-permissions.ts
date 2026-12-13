import type { Permission } from '@/server/permissions';
import type { UserRole } from '@/server/session';

/**
 * RBAC no servidor (R-09). Matriz estática de permissões por papel.
 * Fonte única consumida por `server/authorize.ts`; delegação dinâmica
 * (permission_delegation) entra na F2 e consulta esta base.
 *
 * Os literais de permissão são agrupados por linha para respeitar o limite
 * de 100 linhas significativas por arquivo (STE-DEV R-03).
 */
const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  SUPORTE: [
    'organization:read', 'organization:create', 'organization:update', 'organization:archive',
    'user:read', 'user:create', 'user:update', 'user:archive',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:triage', 'lead:assign', 'lead:delegate', 'lead:convert',
    'audit:read', 'consent:read',
    'config:read', 'config:product:manage', 'config:company:manage', 'config:link:manage',
    'config:participation:manage', 'config:license-price:manage', 'config:policy:manage',
    'conta:read', 'billing:read', 'billing:activation:confirm', 'billing:activation:send-boleto',
    'comodato:emit', 'comodato:send-boleto', 'comodato:confirm',
    'distribution:read', 'distribution:manage', 'route:manage',
    'compliance:read', 'compliance:manage', 'outbox:read', 'equipment:stock-entry',
    'equipment:stock-read', 'equipment:request', 'equipment:request:manage',
    'equipment:dispatch', 'equipment:receive', 'equipment:return', 'equipment:signal:simulate',
    'closing:generate', 'closing:emit', 'closing:dispute:resolve',
  ],
  ESTOQUISTA: [
    'organization:read', 'session:read-own', 'session:revoke', 'config:read',
    'equipment:stock-entry',
  ],
  GESTOR: [
    'organization:read', 'organization:create', 'organization:update',
    'user:read', 'user:create', 'user:update',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:delegate', 'lead:convert', 'compliance:read',
    'config:read', 'distribution:read', 'conta:read', 'billing:read',
    'equipment:request', 'equipment:request:manage', 'equipment:dispatch',
    'equipment:receive', 'equipment:return', 'equipment:signal:simulate', 'comodato:emit',
    'closing:dispute:resolve', 'compliance:accept',
  ],
  COORDENADOR: [
    'organization:read', 'user:read', 'session:read-own', 'session:revoke',
    'lead:read', 'compliance:read', 'config:read',
  ],
  INTEGRADOR: [
    'organization:read', 'organization:create', 'organization:update',
    'user:read', 'user:create', 'user:update',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:delegate', 'lead:convert', 'compliance:read',
    'config:read', 'conta:read', 'conta:manage', 'billing:read', 'billing:manage',
    'equipment:request', 'equipment:receive', 'closing:dispute', 'compliance:accept',
    'margin:create', 'margin:read', 'margin:update', 'margin:activate', 'margin:archive',
  ],
  FUNCIONARIO: [
    'organization:read', 'session:read-own', 'session:revoke',
    'compliance:read', 'config:read', 'conta:read', 'billing:read',
  ],
};

export function hasRolePermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
