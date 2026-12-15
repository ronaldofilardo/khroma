import type { ActivationConfirmedBy, ChargeChannel, ChargeStatus } from '@prisma/client';
import type { ChargeKindType } from './faturamento-types';
import type { ActivationWorkflowStep } from './activation-workflow-rules';

export type HierarchyCharge = {
  readonly id: string;
  readonly period: string;
  readonly dueDate: Date;
  readonly totalAmount: { toString(): string };
  readonly channel: ChargeChannel;
  readonly status: ChargeStatus;
  readonly split: string;
  readonly paidAt: Date | null;
  readonly confirmedBy: ActivationConfirmedBy | null;
  readonly confirmationReason: string | null;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly consumerAccountId: string;
  readonly organizationId: string;
  readonly consumerAccount: { readonly id: string; readonly name: string };
  readonly items?: readonly { readonly amount: { toString(): string } }[];
};

export type ConsumerChargeItemDto = {
  readonly id: string;
  readonly period: string;
  readonly dueDate: Date;
  readonly totalAmount: number;
  readonly channel: ChargeChannel;
  readonly status: ChargeStatus;
  readonly type: ChargeKindType;
  readonly split: string;
  readonly hasComodato?: boolean;
  readonly paidAt: Date | null;
  readonly confirmedBy: string | null;
  readonly confirmationReason: string | null;
  /** Etapa do fluxo manual da 1ª licença; `null` fora dele. */
  readonly activationStep: ActivationWorkflowStep | null;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
  readonly canSendBoleto: boolean;
  readonly canConfirmPayment: boolean;
};
