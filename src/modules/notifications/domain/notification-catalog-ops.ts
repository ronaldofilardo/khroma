import type { NotificationSpec, NotificationType } from './notification-types';

type OpsNotificationType = Extract<
  NotificationType,
  | 'EQUIPMENT_REQUEST_CENTRAL'
  | 'EQUIPMENT_REQUEST_ESCALATED'
  | 'EQUIPMENT_RMA_OPENED'
  | 'LOCATION_SLA_EXPIRED'
  | 'EQUIPMENT_REQUEST_DISTRIBUTOR'
  | 'EQUIPMENT_DISPATCHED_GESTOR'
  | 'EQUIPMENT_REQUEST_UPDATED'
  | 'EQUIPMENT_RECEIPT_CONFIRMED'
  | 'EQUIPMENT_DISPATCHED_INTEGRATOR'
  | 'EQUIPMENT_PENDING_LOCATION'
  | 'EQUIPMENT_AWAITING_INSTALL'
  | 'LOCATION_VALIDATION_DUE'
  | 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT'
  | 'GESTOR_LOCATION_SLA_ALERT'
>;

export const NOTIFICATION_CATALOG_OPS: Record<OpsNotificationType, NotificationSpec> = {
  EQUIPMENT_REQUEST_CENTRAL: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:request:manage', allowedRoles: ['SUPORTE'], mutable: false, label: 'Pedido de equipamento no central' },
  EQUIPMENT_REQUEST_ESCALATED: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:request:manage', allowedRoles: ['SUPORTE'], mutable: false, label: 'Pedido encaminhado ao suporte' },
  EQUIPMENT_RMA_OPENED: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:return', allowedRoles: ['SUPORTE'], mutable: false, label: 'Devolução ou RMA aberto' },
  LOCATION_SLA_EXPIRED: { kind: 'PENDENCIA', category: 'LOCALIZACAO', requiredPermission: 'billing:activation:confirm', allowedRoles: ['SUPORTE'], mutable: false, label: 'SLA de localização vencido (48h)' },
  EQUIPMENT_REQUEST_DISTRIBUTOR: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:request:manage', allowedRoles: ['GESTOR', 'COORDENADOR'], mutable: false, label: 'Pedido de equipamento ao distribuidor' },
  EQUIPMENT_DISPATCHED_GESTOR: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:receive', allowedRoles: ['GESTOR', 'COORDENADOR'], mutable: false, label: 'Equipamento despachado ao gestor' },
  EQUIPMENT_REQUEST_UPDATED: { kind: 'AVISO', category: 'ESTOQUE', requiredPermission: 'equipment:request', allowedRoles: ['GESTOR', 'COORDENADOR', 'INTEGRADOR'], mutable: true, label: 'Atualização de pedido de equipamento' },
  EQUIPMENT_RECEIPT_CONFIRMED: { kind: 'AVISO', category: 'ESTOQUE', requiredPermission: 'equipment:dispatch', allowedRoles: ['GESTOR', 'COORDENADOR'], mutable: true, label: 'Recebimento confirmado pelo integrador' },
  EQUIPMENT_DISPATCHED_INTEGRATOR: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:receive', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Equipamento despachado ao integrador' },
  EQUIPMENT_PENDING_LOCATION: { kind: 'PENDENCIA', category: 'LOCALIZACAO', requiredPermission: 'location:checkin', allowedRoles: ['INTEGRADOR', 'FUNCIONARIO'], mutable: false, label: 'Localização pendente para ativar' },
  EQUIPMENT_AWAITING_INSTALL: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'location:checkin', allowedRoles: ['FUNCIONARIO'], mutable: false, label: 'Equipamento aguardando instalação' },
  LOCATION_VALIDATION_DUE: { kind: 'PENDENCIA', category: 'LOCALIZACAO', requiredPermission: 'location:checkin', allowedRoles: ['FUNCIONARIO'], mutable: false, label: 'Localização a validar em visita' },
  GESTOR_PORTFOLIO_EQUIPMENT_ALERT: { kind: 'AVISO', category: 'ESTOQUE', requiredPermission: 'equipment:request:manage', allowedRoles: ['GESTOR'], mutable: true, label: 'Pedido central ou RMA na carteira' },
  GESTOR_LOCATION_SLA_ALERT: { kind: 'AVISO', category: 'LOCALIZACAO', requiredPermission: 'location:read', allowedRoles: ['GESTOR'], mutable: true, label: 'SLA de localização vencido na carteira' },
};
