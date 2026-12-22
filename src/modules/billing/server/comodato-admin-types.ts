import type { ComodatoManualStep } from '@/modules/billing/domain/comodato-manual-workflow-rules';

export type ComodatoLinkedSerialDto = {
  readonly serialNumber: string;
  readonly linkStatus: 'RESERVED' | 'ACTIVE';
};

export type ScopedComodatoInstallmentDto = {
  readonly id: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly amount: number;
  readonly dueDate: string;
  readonly status: string;
  readonly boletoSentAt: string | null;
  readonly boletoReference: string | null;
  readonly integratorReportedPaidAt: string | null;
  readonly paidAt: string | null;
  readonly step: ComodatoManualStep | null;
  readonly isUnifiedWithActivation: boolean;
  readonly canSendBoleto: boolean;
  readonly canReportPayment: boolean;
  readonly canConfirmPayment: boolean;
};

export type ScopedComodatoRowDto = {
  readonly id: string;
  readonly equipmentRequestId: string | null;
  readonly activationChargeId: string | null;
  readonly requestCode: string | null;
  readonly integratorOrgId: string;
  readonly integratorName: string;
  readonly consumerGroupKey: string;
  readonly consumerGroupLabel: string;
  readonly managerId: string | null;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly quantity: number;
  readonly totalAmount: number;
  readonly installmentsCount: number;
  readonly paidInstallmentsCount: number;
  readonly status: string;
  readonly linkedSerials: readonly ComodatoLinkedSerialDto[];
  readonly installments: readonly ScopedComodatoInstallmentDto[];
  readonly activeInstallment: ScopedComodatoInstallmentDto | null;
};
