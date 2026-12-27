import { roundAmount } from '@/modules/billing/domain/decimal-rules';

export type DistributionFilterKey = 'todos' | 'pendentes-nf' | 'nf-a-validar' | 'prontos-pagar' | 'pagos';

export type GroupableLine = {
  readonly id: string;
  readonly actor: string;
  readonly role: string;
  readonly actorCompanyId: string | null;
  readonly companyName: string | null;
  readonly actorOrgId: string | null;
  readonly orgName: string | null;
  readonly productCode: string;
  readonly productName: string;
  readonly sharePercent: number;
  readonly amount: number;
  readonly status: string;
  readonly invoiceId: string | null;
  readonly invoiceNumber: string | null;
  readonly invoiceAmount: number | null;
  readonly invoiceStatus: string;
  readonly description: string;
};

export type SupplierGroup = {
  readonly key: string;
  readonly actor: 'FORNECEDOR' | 'GESTOR' | 'SUPORTE';
  readonly actorCompanyId: string | null;
  readonly actorOrgId: string | null;
  readonly displayName: string;
  readonly totalAmount: number;
  readonly invoiceNumber: string | null;
  readonly invoiceAmount: number | null;
  readonly invoiceDifference: number | null;
  readonly stage: Exclude<DistributionFilterKey, 'todos'>;
  readonly lines: readonly GroupableLine[];
};

export type PeriodGroup = {
  readonly period: string;
  readonly totalAmount: number;
  readonly suppliersTotal: number;
  readonly managersTotal: number;
  readonly supportTotal: number;
  readonly groups: readonly SupplierGroup[];
};

export function computeInvoiceDifference(
  expectedTotal: number,
  invoiceAmount: number | null,
): number | null {
  if (invoiceAmount === null) return null;
  const diff = roundAmount(invoiceAmount - expectedTotal);
  return Math.abs(diff) < 0.01 ? null : diff;
}

export function resolveGroupStage(
  actor: string,
  lines: readonly GroupableLine[],
): Exclude<DistributionFilterKey, 'todos'> {
  if (lines.every((line) => line.status === 'PAGO' || line.status === 'CONCILIADO')) return 'pagos';
  if (actor === 'SUPORTE') return 'prontos-pagar';
  if (lines.some((line) => line.invoiceStatus === 'NF_INFORMADA')) return 'nf-a-validar';
  if (lines.every((line) => line.invoiceStatus === 'NF_VALIDADA')) return 'prontos-pagar';
  return 'pendentes-nf';
}
