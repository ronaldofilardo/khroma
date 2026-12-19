import type { DistributionActor } from './distribution-types';

export type LineInvoiceStatus = 'AGUARDANDO_NF' | 'NF_VALIDADA' | 'DISPENSADA';
export type LineStatus = 'PREVISTO' | 'PAGO' | 'CONCILIADO';

/** Empresas (Fornecedor) e Gestores precisam apresentar NF para receber; Khroma (SUPORTE) é dispensada. */
export function requiresInvoice(actor: DistributionActor): boolean {
  return actor === 'FORNECEDOR' || actor === 'GESTOR';
}

export function initialInvoiceStatus(actor: DistributionActor): LineInvoiceStatus {
  return requiresInvoice(actor) ? 'AGUARDANDO_NF' : 'DISPENSADA';
}

export function getLinePaymentBlockReason(line: {
  readonly actor: DistributionActor;
  readonly status: LineStatus;
  readonly invoiceStatus: string;
}): string | null {
  if (line.status !== 'PREVISTO') {
    return `Linha já está em status ${line.status}.`;
  }
  if (requiresInvoice(line.actor) && line.invoiceStatus !== 'NF_VALIDADA') {
    return 'Valide a Nota Fiscal antes de liberar o pagamento desta linha.';
  }
  return null;
}

export function resolveAggregateRunStatus(
  lineStatuses: ReadonlyArray<LineStatus>,
): 'PREVISTO' | 'PAGO' | 'CONCILIADO' {
  if (lineStatuses.length === 0) return 'PREVISTO';
  if (lineStatuses.every((status) => status === 'CONCILIADO')) return 'CONCILIADO';
  if (lineStatuses.every((status) => status === 'PAGO' || status === 'CONCILIADO')) return 'PAGO';
  return 'PREVISTO';
}
