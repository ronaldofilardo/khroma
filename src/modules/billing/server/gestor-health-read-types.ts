import type { GestorAsaasConnectionState } from '@/modules/billing/domain/gestor-asaas-status-rules';
import type { OverdueBucket, PaymentOriginLabel } from '@/modules/billing/domain/gestor-overdue-rules';
import type {
  ClosingHealthStatus,
  HealthSemaphore,
  MonthlyAdherence,
  MonthlyHealthEvolutionPoint,
} from '@/modules/billing/domain/gestor-health-rules';

export type GestorChargeHealthRow = {
  readonly id: string;
  readonly organizationId: string;
  readonly consumerAccountId: string;
  readonly channel: string;
  readonly status: string;
  readonly split?: string;
  readonly period: string;
  readonly dueDate: Date;
  readonly paidAt: Date | null;
  readonly boletoSentAt?: Date | null;
  readonly integratorReportedPaidAt?: Date | null;
  readonly installmentNumber: number | null;
  readonly totalInstallments: number | null;
  readonly installmentLabel: string | null;
  readonly settlementSource: string | null;
  readonly lastSyncedAt: Date | null;
  readonly createdAt: Date;
};

export type GestorIntegratorHealthDto = {
  readonly integratorId: string;
  readonly integratorName: string;
  readonly consumersCount: number;
  readonly activeLicensesCount: number;
  readonly asaasEnabled: boolean;
  readonly connectionState: GestorAsaasConnectionState;
  readonly lastSyncAt: string | null;
  readonly isSyncStale: boolean;
  readonly adherence: MonthlyAdherence;
  readonly overdue1to30Count: number;
  readonly overdue31to60Count: number;
  readonly overdue60PlusCount: number;
  readonly overdueTotalCount: number;
  readonly closingStatus: ClosingHealthStatus;
  readonly openDisputesCount: number;
  readonly hasActiveAccessBlock: boolean;
  readonly activeAccessBlockReason: string | null;
  readonly semaphore: HealthSemaphore;
};

export type GestorConsumerAttentionDto = {
  readonly consumerId: string;
  readonly consumerName: string;
  readonly integratorId: string;
  readonly integratorName: string;
  readonly installmentNumber: number | null;
  readonly totalInstallments: number | null;
  readonly period: string | null;
  readonly status: string;
  readonly daysOverdue: number;
  readonly overdueBucket: OverdueBucket;
  readonly paymentOrigin: PaymentOriginLabel;
};

export type GestorAttentionCounts = {
  readonly overdueClosingsCount: number;
  readonly blockedIntegratorsCount: number;
  readonly asaasAttentionCount: number;
  readonly consumersOver30DaysCount: number;
  readonly openDisputesCount: number;
  readonly unassignedLeadsCount: number;
};

export type GestorPortfolioKpis = {
  readonly activeIntegratorsCount: number;
  readonly adherence: MonthlyAdherence;
  readonly overdueTotalCount: number;
  readonly overdue1to30Count: number;
  readonly overdue31to60Count: number;
  readonly overdue60PlusCount: number;
  readonly activeConsumersCount: number;
  readonly activeLicensesCount: number;
  readonly openDisputesCount: number;
};

export type GestorPortfolioHealthDto = {
  readonly updatedAtIso: string;
  readonly attention: GestorAttentionCounts;
  readonly kpis: GestorPortfolioKpis;
  readonly integrators: readonly GestorIntegratorHealthDto[];
  readonly consumersInAttention: readonly GestorConsumerAttentionDto[];
};

export type GestorIntegratorDetailHealthDto = {
  readonly updatedAtIso: string;
  readonly integrator: GestorIntegratorHealthDto;
  readonly evolution6Months: readonly MonthlyHealthEvolutionPoint[];
};
