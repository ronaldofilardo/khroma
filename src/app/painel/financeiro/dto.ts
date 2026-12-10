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
  readonly paidAt: string | null;
  readonly confirmedBy: string | null;
  /** Etapa do fluxo manual da 1ª licença; `null` quando não é a 1ª licença. */
  readonly activationStep: ActivationWorkflowStep | null;
  readonly boletoSentAt: string | null;
  readonly integratorReportedPaidAt: string | null;
  readonly canReportPayment: boolean;
  readonly canMarkPaid: boolean;
  readonly lines: readonly ChargeLineDto[];
};

export type ReportLineDto = {
  readonly id: string;
  readonly type: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly amount: number;
};

export type ReportDto = {
  readonly id: string;
  readonly period: string;
  readonly dueDate: string | null;
  readonly total: number;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly generatedAt: string;
  readonly paidAt: string | null;
  readonly lines: readonly ReportLineDto[];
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
