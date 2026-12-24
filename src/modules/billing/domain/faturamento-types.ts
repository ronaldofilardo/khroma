import type { ActivationStatus } from './activation-status-rules';

export type ChargeStatus = 'EMITIDA' | 'PAGA' | 'VENCIDA' | 'CANCELADA' | 'ESTORNADA';
export type ChargeChannel = 'ASAAS' | 'OWN' | 'INTEGRADOR_ASAAS';
export type ActivationConfirmedBy = 'GATEWAY' | 'SUPORTE_MANUAL' | 'INTEGRADOR_OWN';
export type ChargeKindType = 'ATIVACAO' | 'MENSALIDADE' | 'RECORRENTE';

export type FaturamentoFilters = {
  readonly period?: string;
  readonly chargeStatus?: readonly ChargeStatus[];
  readonly activationStatus?: readonly ActivationStatus[];
  readonly integratorId?: string;
  readonly consumerQuery?: string;
  readonly page?: number;
  readonly pageSize?: number;
};

export type FaturamentoHealthSummary = {
  readonly totalBilled: number;
  readonly totalReceived: number;
  readonly totalOverdue: number;
  readonly waitingActivationCount: number;
  readonly activatedCount: number;
  readonly blockedCount: number;
  readonly deactivatedCount: number;
};

export * from './faturamento-hierarchy-types';
