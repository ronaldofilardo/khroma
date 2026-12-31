import type { NotificationSpec, NotificationType } from './notification-types';

type BillingNotificationType = Extract<
  NotificationType,
  | 'FIRST_LICENSE_BOLETO_REQUESTED' | 'FIRST_LICENSE_PAYMENT_REPORTED' | 'COMODATO_PAYMENT_REPORTED'
  | 'CLOSING_DISPUTE_OPENED' | 'CLOSING_OVERDUE_BLOCKED' | 'ASAAS_EVENT_ANOMALY'
  | 'COMODATO_WITHDRAWAL_STARTED' | 'INTEGRATOR_OVERDUE_BRACKET' | 'INTEGRATOR_ACCESS_CHANGED'
  | 'CONSUMER_DELINQUENCY_ALERT' | 'FIRST_LICENSE_BOLETO_SENT' | 'PAYMENT_CONFIRMED'
  | 'LICENSE_STATUS_CHANGED' | 'CLOSING_REPORT_EMITTED' | 'CLOSING_DEADLINE_SOON'
  | 'CLOSING_OVERDUE_OR_BLOCKED' | 'CLOSING_DISPUTE_RESOLVED' | 'INTEGRATOR_ASAAS_PAID'
  | 'INTEGRATOR_ASAAS_PENDING_LINK' | 'INTEGRATOR_ASAAS_ERROR' | 'COMODATO_WITHDRAWAL_PENDING'
  | 'GESTOR_FIRST_LICENSE_ACTIVITY' | 'GESTOR_COMODATO_PAYMENT_REPORTED'
>;

// Blindagem financeira: FUNCIONARIO nunca integra allowedRoles neste catálogo.
export const NOTIFICATION_CATALOG_BILLING: Record<BillingNotificationType, NotificationSpec> = {
  FIRST_LICENSE_BOLETO_REQUESTED: { kind: 'PENDENCIA', category: 'LICENCA', requiredPermission: 'billing:activation:send-boleto', allowedRoles: ['SUPORTE'], mutable: false, label: 'Solicitação de boleto da 1ª licença' },
  FIRST_LICENSE_PAYMENT_REPORTED: { kind: 'PENDENCIA', category: 'LICENCA', requiredPermission: 'billing:activation:confirm', allowedRoles: ['SUPORTE'], mutable: false, label: 'Pagamento da 1ª licença informado' },
  COMODATO_PAYMENT_REPORTED: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'billing:comodato:confirm', allowedRoles: ['SUPORTE'], mutable: false, label: 'Pagamento de comodato informado' },
  CLOSING_DISPUTE_OPENED: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'closing:dispute:resolve', allowedRoles: ['SUPORTE', 'GESTOR'], mutable: false, label: 'Contestação de fechamento aberta' },
  CLOSING_OVERDUE_BLOCKED: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:read', allowedRoles: ['SUPORTE'], mutable: true, label: 'Fechamento vencido e bloqueio' },
  ASAAS_EVENT_ANOMALY: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'audit:read', allowedRoles: ['SUPORTE'], mutable: true, label: 'Falha ou divergência em evento Asaas' },
  COMODATO_WITHDRAWAL_STARTED: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'equipment:return', allowedRoles: ['GESTOR'], mutable: false, label: 'Retirada de comodato pelo integrador' },
  INTEGRATOR_OVERDUE_BRACKET: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:read', allowedRoles: ['GESTOR'], mutable: true, label: 'Integrador em nova faixa de atraso' },
  INTEGRATOR_ACCESS_CHANGED: { kind: 'AVISO', category: 'CONTA', requiredPermission: 'billing:read', allowedRoles: ['GESTOR'], mutable: true, label: 'Integrador bloqueado ou desbloqueado' },
  CONSUMER_DELINQUENCY_ALERT: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:read', allowedRoles: ['GESTOR'], mutable: true, label: 'Inadimplência de cliente (sem valor)' },
  GESTOR_FIRST_LICENSE_ACTIVITY: { kind: 'AVISO', category: 'LICENCA', requiredPermission: 'billing:read', allowedRoles: ['GESTOR'], mutable: true, label: 'Atividade de 1ª licença na carteira' },
  GESTOR_COMODATO_PAYMENT_REPORTED: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:read', allowedRoles: ['GESTOR'], mutable: true, label: 'Pagamento de comodato informado na carteira' },
  FIRST_LICENSE_BOLETO_SENT: { kind: 'PENDENCIA', category: 'LICENCA', requiredPermission: 'billing:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Boleto da 1ª licença disponível' },
  PAYMENT_CONFIRMED: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:read', allowedRoles: ['INTEGRADOR'], mutable: true, label: 'Pagamento confirmado' },
  LICENSE_STATUS_CHANGED: { kind: 'AVISO', category: 'LICENCA', requiredPermission: 'conta:read', allowedRoles: ['INTEGRADOR'], mutable: true, label: 'Licença ativada, bloqueada ou desativada' },
  CLOSING_REPORT_EMITTED: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'closing:dispute', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Relatório de fechamento emitido' },
  CLOSING_DEADLINE_SOON: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'billing:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Prazo de fechamento próximo' },
  CLOSING_OVERDUE_OR_BLOCKED: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'billing:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Fechamento vencido ou acesso bloqueado' },
  CLOSING_DISPUTE_RESOLVED: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'closing:dispute', allowedRoles: ['INTEGRADOR'], mutable: true, label: 'Contestação resolvida' },
  INTEGRATOR_ASAAS_PAID: { kind: 'AVISO', category: 'FINANCEIRO', requiredPermission: 'billing:asaas:manage', allowedRoles: ['INTEGRADOR'], mutable: true, label: 'Pagamento recebido no Asaas próprio' },
  INTEGRATOR_ASAAS_PENDING_LINK: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'billing:asaas:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Parcela sem link ou vencida' },
  INTEGRATOR_ASAAS_ERROR: { kind: 'PENDENCIA', category: 'FINANCEIRO', requiredPermission: 'billing:asaas:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Erro na conexão Asaas próprio' },
  COMODATO_WITHDRAWAL_PENDING: { kind: 'PENDENCIA', category: 'ESTOQUE', requiredPermission: 'billing:manage', allowedRoles: ['INTEGRADOR'], mutable: false, label: 'Retirada de comodato aguardando destino' },
};
