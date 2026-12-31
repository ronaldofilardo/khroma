export const NOTIFICATION_KINDS = ['PENDENCIA', 'AVISO'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const NOTIFICATION_CATEGORIES = [
  'ESTOQUE', 'LICENCA', 'LEADS', 'FINANCEIRO', 'LOCALIZACAO', 'CONTA',
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const NOTIFICATION_ROLES = [
  'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO',
] as const;
export type NotificationRole = (typeof NOTIFICATION_ROLES)[number];

export const NOTIFICATION_TYPES = [
  'FIRST_LICENSE_BOLETO_REQUESTED', 'FIRST_LICENSE_PAYMENT_REPORTED', 'COMODATO_PAYMENT_REPORTED',
  'EQUIPMENT_REQUEST_CENTRAL', 'EQUIPMENT_REQUEST_ESCALATED', 'CLOSING_DISPUTE_OPENED',
  'LEAD_UNROUTED', 'CLOSING_OVERDUE_BLOCKED', 'ASAAS_EVENT_ANOMALY', 'EQUIPMENT_RMA_OPENED',
  'LOCATION_SLA_EXPIRED', 'EQUIPMENT_REQUEST_DISTRIBUTOR', 'EQUIPMENT_DISPATCHED_GESTOR',
  'EQUIPMENT_REQUEST_UPDATED', 'EQUIPMENT_RECEIPT_CONFIRMED', 'COMODATO_WITHDRAWAL_STARTED',
  'LEAD_ASSIGNED_GESTOR', 'INTEGRATOR_OVERDUE_BRACKET', 'INTEGRATOR_ACCESS_CHANGED',
  'CONSUMER_DELINQUENCY_ALERT', 'PORTFOLIO_LINK_CHANGED', 'EQUIPMENT_DISPATCHED_INTEGRATOR',
  'LEAD_ASSIGNED_INTEGRATOR', 'FIRST_LICENSE_BOLETO_SENT', 'PAYMENT_CONFIRMED',
  'EQUIPMENT_PENDING_LOCATION', 'LICENSE_STATUS_CHANGED', 'CLOSING_REPORT_EMITTED',
  'CLOSING_DEADLINE_SOON', 'CLOSING_OVERDUE_OR_BLOCKED', 'CLOSING_DISPUTE_RESOLVED',
  'INTEGRATOR_ASAAS_PAID', 'INTEGRATOR_ASAAS_PENDING_LINK', 'INTEGRATOR_ASAAS_ERROR',
  'COMODATO_WITHDRAWAL_PENDING', 'EQUIPMENT_AWAITING_INSTALL', 'LOCATION_VALIDATION_DUE',
  'LEGAL_ACCEPTANCE_PENDING', 'ACCOUNT_STATUS_CHANGED',
  'GESTOR_FIRST_LICENSE_ACTIVITY', 'GESTOR_COMODATO_PAYMENT_REPORTED', 'GESTOR_PORTFOLIO_EQUIPMENT_ALERT', 'GESTOR_LOCATION_SLA_ALERT',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type NotificationSpec = {
  readonly kind: NotificationKind;
  readonly category: NotificationCategory;
  readonly requiredPermission: string;
  readonly allowedRoles: readonly NotificationRole[];
  readonly mutable: boolean;
  readonly label: string;
};

export type NotificationSummaryDto = {
  readonly recipientId: string;
  readonly notificationId: string;
  readonly kind: NotificationKind;
  readonly category: NotificationCategory;
  readonly type: NotificationType;
  readonly title: string;
  readonly body: string;
  readonly href: string;
  readonly groupCount: number;
  readonly readAt: string | null;
  readonly resolvedAt: string | null;
  readonly createdAt: string;
};

export type NotificationCountsDto = {
  readonly pendingCount: number;
  readonly unreadAvisoCount: number;
  readonly totalCount: number;
};

export type NotificationPreferenceDto = {
  readonly type: NotificationType;
  readonly category: NotificationCategory;
  readonly label: string;
  readonly muted: boolean;
};
