import type { ActivationStatus } from './activation-status-rules';
import type {
  ActivationConfirmedBy,
  ChargeChannel,
  ChargeKindType,
  ChargeStatus,
} from './faturamento-enums';

export type { ActivationConfirmedBy, ChargeChannel, ChargeKindType, ChargeStatus };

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
