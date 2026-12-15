import type { DecimalLike } from './finance-raw-panel-types';
import {
  canReportComodatoPayment,
  resolveComodatoInstallmentStep,
  type ComodatoManualStep,
} from '@/modules/billing/domain/comodato-manual-workflow-rules';

export type ComodatoInstallmentDto = {
  readonly id: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly dueDate: string;
  readonly amount: number;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly boletoSentAt: string | null;
  readonly boletoReference: string | null;
  readonly integratorReportedPaidAt: string | null;
  readonly paidAt: string | null;
  readonly step: ComodatoManualStep | null;
  readonly isUnifiedWithActivation: boolean;
  readonly canReportPayment: boolean;
};

export type ComodatoChargeDto = {
  readonly id: string;
  readonly activationChargeId: string | null;
  readonly productCode: string;
  readonly productName: string;
  readonly quantity: number;
  readonly totalAmount: number;
  readonly installmentsCount: number;
  readonly paidInstallmentsCount: number;
  readonly status: string;
  readonly createdAt: string;
  readonly linkedSerials: readonly { readonly serialNumber: string; readonly linkStatus: string }[];
  readonly installments: readonly ComodatoInstallmentDto[];
};

type RawComodatoCharge = {
  readonly id: string;
  readonly activationChargeId?: string | null;
  readonly quantity: number;
  readonly totalAmount: DecimalLike;
  readonly installmentsCount: number;
  readonly status: string;
  readonly createdAt: Date;
  readonly product: { readonly code: string; readonly name: string };
  readonly inventoryLinks?: readonly { readonly status: string; readonly inventory: { readonly serialNumber: string } }[];
  readonly installments: readonly {
    readonly id: string;
    readonly installmentNumber: number;
    readonly totalInstallments: number;
    readonly dueDate: Date;
    readonly amount: DecimalLike;
    readonly status: string;
    readonly asaasChargeId: string | null;
    readonly boletoSentAt: Date | null;
    readonly boletoReference: string | null;
    readonly integratorReportedPaidAt: Date | null;
    readonly paidAt: Date | null;
  }[];
};

export function toComodatoChargeDtos(rows: readonly RawComodatoCharge[]): ComodatoChargeDto[] {
  return rows.map((row) => ({
    id: row.id,
    activationChargeId: row.activationChargeId ?? null,
    productCode: row.product.code,
    productName: row.product.name,
    quantity: row.quantity,
    totalAmount: Number(String(row.totalAmount)),
    installmentsCount: row.installmentsCount,
    paidInstallmentsCount: row.installments.filter((inst) => inst.status === 'PAGA').length,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    linkedSerials: (row.inventoryLinks ?? []).map((link) => ({
      serialNumber: link.inventory.serialNumber,
      linkStatus: link.status,
    })),
    installments: row.installments.map((inst) => ({
      id: inst.id,
      installmentNumber: inst.installmentNumber,
      totalInstallments: inst.totalInstallments,
      dueDate: inst.dueDate.toISOString(),
      amount: Number(String(inst.amount)),
      status: inst.status,
      asaasChargeId: inst.asaasChargeId,
      boletoSentAt: inst.boletoSentAt ? inst.boletoSentAt.toISOString() : null,
      boletoReference: inst.boletoReference,
      integratorReportedPaidAt: inst.integratorReportedPaidAt
        ? inst.integratorReportedPaidAt.toISOString()
        : null,
      paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
      step: resolveComodatoInstallmentStep(inst),
      isUnifiedWithActivation: inst.installmentNumber === 1 && Boolean(row.activationChargeId),
      canReportPayment: !(inst.installmentNumber === 1 && Boolean(row.activationChargeId)) && canReportComodatoPayment(inst),
    })),
  }));
}
