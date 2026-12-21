import type { NotificationSpec, NotificationType } from './notification-types';

type CommonNotificationType = Extract<
  NotificationType,
  | 'LEAD_UNROUTED'
  | 'LEAD_ASSIGNED_GESTOR'
  | 'LEAD_ASSIGNED_INTEGRATOR'
  | 'PORTFOLIO_LINK_CHANGED'
  | 'LEGAL_ACCEPTANCE_PENDING'
  | 'ACCOUNT_STATUS_CHANGED'
>;

export const NOTIFICATION_CATALOG_COMMON: Record<CommonNotificationType, NotificationSpec> = {
  LEAD_UNROUTED: { kind: 'PENDENCIA', category: 'LEADS', requiredPermission: 'lead:assign', allowedRoles: ['SUPORTE'], mutable: false, label: 'Lead sem parceiro para o DDD' },
  LEAD_ASSIGNED_GESTOR: { kind: 'PENDENCIA', category: 'LEADS', requiredPermission: 'lead:delegate', allowedRoles: ['GESTOR', 'COORDENADOR'], mutable: false, label: 'Lead novo para o gestor' },
  LEAD_ASSIGNED_INTEGRATOR: { kind: 'PENDENCIA', category: 'LEADS', requiredPermission: 'lead:convert', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Lead atribuído ao integrador' },
  PORTFOLIO_LINK_CHANGED: { kind: 'AVISO', category: 'CONTA', requiredPermission: 'organization:read', allowedRoles: ['GESTOR', 'COORDENADOR'], mutable: true, label: 'Mudança de carteira ou vínculo' },
  LEGAL_ACCEPTANCE_PENDING: { kind: 'PENDENCIA', category: 'CONTA', requiredPermission: 'compliance:accept', allowedRoles: ['SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO'], mutable: false, label: 'Termos ou contrato aguardando aceite' },
  ACCOUNT_STATUS_CHANGED: { kind: 'AVISO', category: 'CONTA', requiredPermission: 'organization:read', allowedRoles: ['SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO'], mutable: true, label: 'Reativação ou mudança de vínculo' },
};
