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
    'organization:read', 'organization:create', 'organization:update',
    'user:create', 'user:manage',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:assign', 'lead:delegate', 'lead:convert',
    'audit:read',
    'config:read', 'config:product:manage', 'config:company:manage', 'config:link:manage',
    'config:participation:manage', 'config:license-price:manage', 'config:policy:manage',
    'conta:read', 'billing:read', 'billing:executive:read', 'billing:asaas:manage', 'billing:activation:confirm', 'billing:activation:send-boleto',
    'billing:comodato:send-boleto', 'billing:comodato:confirm',
    'distribution:read', 'distribution:manage', 'route:manage',
    'compliance:read', 'compliance:manage', 'compliance:accept', 'outbox:read', 'equipment:stock-entry',
    'equipment:catalog-min',
    'equipment:stock-read', 'equipment:request', 'equipment:request:manage',
    'equipment:dispatch', 'equipment:receive', 'equipment:return', 'equipment:signal:simulate',
    'equipment:purchase-order:manage', 'processor:user:manage',
    'closing:generate', 'closing:emit', 'closing:dispute:resolve',
    'location:read', 'location:create', 'location:manage',
    'notification:read', 'notification:manage',
  ],
  ESTOQUISTA: [
    'organization:read', 'session:read-own', 'session:revoke',
    'equipment:stock-entry', 'equipment:catalog-min',
  ],
  PROCESSADOR: [
    'organization:read', 'session:read-own', 'session:revoke',
    'processor:signal:read', 'processor:signal:toggle',
  ],
  GESTOR: [
    'organization:read', 'organization:create', 'organization:update',
    'user:create',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:delegate', 'lead:convert', 'compliance:read',
    'config:read', 'distribution:read', 'distribution:invoice:submit', 'conta:read', 'billing:read', 'billing:asaas:manage',
    'equipment:request', 'equipment:request:manage', 'equipment:dispatch',
    'equipment:receive', 'equipment:return',
    'closing:dispute:resolve', 'compliance:accept',
    'location:read', 'notification:read', 'notification:manage',
  ],
  COORDENADOR: [
    'organization:read', 'session:read-own', 'session:revoke',
    'lead:read', 'compliance:read', 'compliance:accept',
    'notification:read', 'notification:manage',
  ],
  INTEGRADOR: [
    'organization:read', 'organization:create', 'organization:update',
    'user:create',
    'session:read-own', 'session:revoke',
    'lead:read', 'lead:delegate', 'lead:convert', 'compliance:read',
    'config:read', 'conta:read', 'conta:manage', 'billing:read', 'billing:manage', 'billing:asaas:manage',
    'billing:comodato:report-payment',
    'equipment:request', 'equipment:receive', 'closing:dispute', 'compliance:accept',
    'margin:create', 'margin:read', 'margin:activate',
    'location:read', 'location:checkin', 'location:create', 'location:manage',
    'notification:read', 'notification:manage',
  ],
  FUNCIONARIO: [
    'organization:read', 'session:read-own', 'session:revoke',
    'compliance:read', 'compliance:accept', 'config:read', 'conta:read',
    'location:read', 'location:checkin', 'location:create',
    'notification:read', 'notification:manage',
  ],
};

export function hasRolePermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
