import type { DecimalLike } from './finance-raw-panel-types';

export type ComodatoInstallmentDto = {
  readonly id: string;
  readonly installmentNumber: number;
  readonly totalInstallments: number;
  readonly dueDate: string;
  readonly amount: number;
  readonly status: string;
  readonly asaasChargeId: string | null;
  readonly paidAt: string | null;
};

export type ComodatoChargeDto = {
  readonly id: string;
  readonly productCode: string;
  readonly productName: string;
  readonly quantity: number;
  readonly totalAmount: number;
  readonly installmentsCount: number;
  readonly status: string;
  readonly createdAt: string;
  readonly installments: readonly ComodatoInstallmentDto[];
};

type RawComodatoCharge = {
  readonly id: string;
  readonly quantity: number;
  readonly totalAmount: DecimalLike;
  readonly installmentsCount: number;
  readonly status: string;
  readonly createdAt: Date;
  readonly product: { readonly code: string; readonly name: string };
  readonly installments: readonly {
    readonly id: string;
    readonly installmentNumber: number;
    readonly totalInstallments: number;
    readonly dueDate: Date;
    readonly amount: DecimalLike;
    readonly status: string;
    readonly asaasChargeId: string | null;
    readonly paidAt: Date | null;
  }[];
};

export function toComodatoChargeDtos(rows: readonly RawComodatoCharge[]): ComodatoChargeDto[] {
  return rows.map((row) => ({
    id: row.id,
    productCode: row.product.code,
    productName: row.product.name,
    quantity: row.quantity,
    totalAmount: Number(String(row.totalAmount)),
    installmentsCount: row.installmentsCount,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    installments: row.installments.map((inst) => ({
      id: inst.id,
      installmentNumber: inst.installmentNumber,
      totalInstallments: inst.totalInstallments,
      dueDate: inst.dueDate.toISOString(),
      amount: Number(String(inst.amount)),
      status: inst.status,
      asaasChargeId: inst.asaasChargeId,
      paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
    })),
  }));
}
