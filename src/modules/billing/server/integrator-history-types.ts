import type { IntegratorOperationalStatus } from '@/modules/hierarchy/domain/integrator-status-rules';

export const INTEGRATOR_ASAAS_EXCLUDED_AUDIT_ACTIONS = [
  'GENERATE_INTEGRADOR_ASAAS_CHARGE',
  'REGENERATE_INTEGRADOR_ASAAS_CHARGE',
  'MARK_INTEGRADOR_ASAAS_CHARGE_PAID',
  'MANUAL_PAY_INTEGRADOR_ASAAS_CHARGE',
  'REFUND_INTEGRADOR_ASAAS_CHARGE',
  'SYNC_INTEGRADOR_ASAAS_CHARGE',
  'AMOUNT_MISMATCH_INTEGRADOR_ASAAS_CHARGE',
] as const;

export type IntegratorHistoryTab =
  | 'auditoria'
  | 'ativacoes'
  | 'fechamentos'
  | 'cobrancas'
  | 'bloqueios'
  | 'equipamentos';

export interface IntegratorHistoryHeader {
  readonly id: string;
  readonly name: string;
  readonly managerName: string | null;
  readonly inCustody: boolean;
  readonly settlementDay: number | null;
  readonly operationalStatus: IntegratorOperationalStatus;
  readonly isBlocked: boolean;
  readonly counts: {
    readonly auditoria: number;
    readonly ativacoes: number;
    readonly fechamentos: number;
    readonly cobrancas: number;
    readonly bloqueios: number;
    readonly equipamentos: number;
  };
}

export interface HistoryAuditRow {
  readonly id: string;
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly createdAt: string;
  readonly before: unknown;
  readonly after: unknown;
}

export interface HistoryChargeRow {
  readonly id: string;
  readonly period: string;
  readonly consumerName: string;
  readonly status: string;
  readonly channel: string;
  readonly totalAmount: number;
  readonly dueDate: string;
  readonly paidAt: string | null;
  readonly boletoSentAt: string | null;
  readonly confirmedBy: string | null;
}

export interface HistoryComodatoRow {
  readonly id: string;
  readonly productName: string;
  readonly quantity: number;
  readonly totalAmount: number;
  readonly status: string;
  readonly createdAt: string;
}

export interface HistoryClosingRow {
  readonly id: string;
  readonly period: string;
  readonly version: number;
  readonly status: string;
  readonly totalAmount: number;
  readonly heldAmount: number;
  readonly cutoffDate: string | null;
  readonly dueDate: string | null;
  readonly paidAt: string | null;
  readonly generatedAt: string;
  readonly linesCount: number;
  readonly openDisputesCount: number;
  readonly complementsCount: number;
}

export interface HistoryBlockRow {
  readonly id: string;
  readonly scope: string;
  readonly reason: string;
  readonly startedAt: string;
  readonly endedAt: string | null;
}

export interface HistoryEquipmentRow {
  readonly id: string;
  readonly kind: 'SOLICITACAO' | 'MOVIMENTO';
  readonly summary: string;
  readonly status: string;
  readonly occurredAt: string;
}
