/**
 * DTOs serializáveis do painel financeiro (Sprints E e F).
 * Converte Decimal/Date em primitivos; o total sempre reproduz a soma
 * das linhas (aceite da Sprint E). Serialização em `finance-panel-serialization.ts`.
 */

import type { ActivationWorkflowStep } from '@/modules/billing/domain/activation-workflow-rules';

export type ChargeLineDto = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly amount: number;
};

export type ChargeDto = {
  readonly id: string;
  readonly accountId: string;
  readonly accountName: string;
  readonly period: string;
  readonly dueDate: string;
  readonly total: number;
  readonly channel: string;
  readonly status: string;
  readonly split: string;
  readonly asaasChargeId: string | null;
  readonly asaasInvoiceUrl?: string | null;
  readonly installmentNumber?: number | null;
  readonly totalInstallments?: number | null;
  readonly installmentLabel?: string | null;
  readonly settlementSource?: string | null;
  readonly lastSyncedAt?: string | null;
  readonly isSandbox?: boolean;
  readonly paidAt: string | null;
  readonly confirmedBy: string | null;
  /** Etapa do fluxo manual da 1ª licença; `null` quando não é a 1ª licença. */
  readonly activationStep: ActivationWorkflowStep | null;
  readonly boletoSentAt: string | null;
  readonly boletoReference?: string | null;
  readonly hasComodato?: boolean;
  readonly integratorReportedPaidAt: string | null;
  readonly isFirstLicense: boolean;
  readonly canReportPayment: boolean;
  readonly canMarkPaid: boolean;
  readonly lines: readonly ChargeLineDto[];
};

export type DisputeDto = {
  readonly id: string;
  readonly status: string;
  readonly reason: string;
  readonly resolutionNote: string | null;
  readonly openedAt: string;
};

export type ReportLineDto = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly amount: number;
  readonly licenseCycle: number | null;
  readonly informational?: boolean;
  readonly feeChargePaidAt?: string | null;
  readonly installmentLabel?: string | null;
  readonly dispute: DisputeDto | null;
};

export type ComplementChargeDto = {
  readonly id: string;
  readonly amount: number;
  readonly dueDate: string;
  readonly status: string;
  readonly paidAt: string | null;
};

export type ReportDto = {
  readonly id: string;
  readonly period: string;
  readonly version: number;
  readonly dueDate: string | null;
  readonly cutoffDate: string | null;
  readonly heldAmount: number;
  readonly total: number;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly generatedAt: string;
  readonly paidAt: string | null;
  /** Contestação ainda cabe: relatório GERADO e antes do corte. */
  readonly canContest: boolean;
  readonly lines: readonly ReportLineDto[];
  readonly complementCharges: readonly ComplementChargeDto[];
};

export type BlockDto = {
  readonly id: string;
  readonly scope: string;
  readonly consumerAccountId: string | null;
  readonly reason: string;
  readonly startedAt: string;
};

export type AccountOptionDto = {
  readonly id: string;
  readonly name: string;
  readonly dueDay: number;
};

export type FinancePanelDto = {
  readonly accounts: readonly AccountOptionDto[];
  readonly charges: readonly ChargeDto[];
  readonly reports: readonly ReportDto[];
  readonly blocks: readonly BlockDto[];
};
