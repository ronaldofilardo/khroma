/**
 * Matriz canônica papel × permissão atômica (R-09, dados-seguranca.md §1).
 * A UI esconde botões; o servidor decide. Nunca `role === 'admin'`.
 */

export const PERMISSIONS = [
  'organization:read',
  'organization:create',
  'organization:update',
  'organization:archive',
  'user:read',
  'user:create',
  'user:update',
  'user:archive',
  'session:read-own',
  'session:revoke',
  'lead:read',
  'lead:triage',
  'lead:assign',
  'lead:delegate',
  'lead:convert',
  'audit:read',
  'consent:read',
  'config:read',
  'config:product:manage',
  'config:company:manage',
  'config:link:manage',
  'config:participation:manage',
  'config:license-price:manage',
  'config:policy:manage',
  'conta:read',
  'conta:manage',
  'billing:read',
  'billing:manage',
  'billing:activation:confirm',
  'billing:activation:send-boleto',
  'distribution:read',
  'distribution:manage',
  'route:manage',
  'compliance:read',
  'compliance:manage',
  'outbox:read',
  'equipment:stock-entry',
] as const;

export type Permission = (typeof PERMISSIONS)[number];
