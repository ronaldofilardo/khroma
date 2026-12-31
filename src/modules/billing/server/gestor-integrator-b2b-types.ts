export type GestorIntegratorComplementDto = {
  readonly id: string;
  readonly amount: number;
  readonly dueDateIso: string;
  readonly status: string;
  readonly paidAtIso: string | null;
};

export type GestorIntegratorClosingDto = {
  readonly id: string;
  readonly period: string;
  readonly version: number;
  readonly status: string;
  readonly totalAmount: number;
  readonly heldAmount: number;
  readonly cutoffDateIso: string | null;
  readonly dueDateIso: string | null;
  readonly paidAtIso: string | null;
  readonly complements: readonly GestorIntegratorComplementDto[];
};

export type GestorIntegratorComodatoDto = {
  readonly id: string;
  readonly productLabel: string;
  readonly quantity: number;
  readonly totalAmount: number;
  readonly status: string;
  readonly paidCount: number;
  readonly overdueCount: number;
  readonly reportedCount: number;
  readonly totalInstallments: number;
  readonly nextDueDateIso: string | null;
};

export type GestorIntegratorWithdrawalDto = {
  readonly id: string;
  readonly serialNumber: string;
  readonly productName: string;
  readonly status: string;
  readonly remainingInstallments: number;
  readonly installmentAmount: number;
  readonly returnDeadlineIso: string;
  readonly penaltyAmount: number | null;
  readonly isOverdue: boolean;
};

export type GestorIntegratorFirstLicenseDto = {
  readonly chargeId: string;
  readonly consumerAccountId: string;
  readonly consumerName: string;
  readonly period: string;
  readonly split: string;
  readonly status: string;
  readonly dueDateIso: string;
  readonly boletoSentAtIso: string | null;
  readonly integratorReportedPaidAtIso: string | null;
};

export type GestorIntegratorB2bSummaryDto = {
  readonly closings: readonly GestorIntegratorClosingDto[];
  readonly comodatos: readonly GestorIntegratorComodatoDto[];
  readonly withdrawals: readonly GestorIntegratorWithdrawalDto[];
  readonly firstLicenses: readonly GestorIntegratorFirstLicenseDto[];
};
