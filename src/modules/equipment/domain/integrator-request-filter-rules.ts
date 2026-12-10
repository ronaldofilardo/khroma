import type { EquipmentRequestStatus } from './request-status';
import { summarizeRequestReceipt, type RequestReceiptInput } from './request-receipt-summary-rules';

export type IntegratorStatusFilter = 'all' | 'pending' | 'in_transit' | 'released' | 'closed';
export type IntegratorPurposeFilter = 'all' | 'consumer' | 'stock';

export type FilterableIntegratorRequest = RequestReceiptInput & {
  readonly status: EquipmentRequestStatus;
  readonly consumerAccountId?: string | null;
  readonly consumerAccount?: { readonly name: string } | null;
};

export type IntegratorRequestFilterCounts = {
  readonly all: number;
  readonly pending: number;
  readonly inTransit: number;
  readonly released: number;
  readonly closed: number;
};

function isInTransitOrPartial(request: FilterableIntegratorRequest): boolean {
  const summary = summarizeRequestReceipt(request);
  return summary.inTransitCount > 0 || summary.coverageStatus === 'PARCIAL';
}

export function isOpenIntegratorRequest(request: FilterableIntegratorRequest): boolean {
  if (request.status === 'PENDENTE' || request.status === 'ENCAMINHADO_SUPORTE') return true;
  if (request.status === 'ATENDIDO') return isInTransitOrPartial(request);
  return false;
}

const STATUS_PREDICATES: Record<IntegratorStatusFilter, (req: FilterableIntegratorRequest) => boolean> = {
  all: () => true,
  pending: (req) => req.status === 'PENDENTE' || req.status === 'ENCAMINHADO_SUPORTE',
  in_transit: (req) => isInTransitOrPartial(req),
  released: (req) => req.status === 'ATENDIDO',
  closed: (req) => req.status === 'CANCELADO' || req.status === 'RECUSADO',
};

export function matchesIntegratorRequestFilters(
  request: FilterableIntegratorRequest, statusFilter: IntegratorStatusFilter, purposeFilter: IntegratorPurposeFilter,
): boolean {
  const hasConsumer = Boolean(request.consumerAccountId || request.consumerAccount);
  if (purposeFilter === 'consumer' && !hasConsumer) return false;
  if (purposeFilter === 'stock' && hasConsumer) return false;
  return STATUS_PREDICATES[statusFilter](request);
}

export function countIntegratorRequestsByStatus(
  requests: readonly FilterableIntegratorRequest[],
): IntegratorRequestFilterCounts {
  return {
    all: requests.length,
    pending: requests.filter((req) => matchesIntegratorRequestFilters(req, 'pending', 'all')).length,
    inTransit: requests.filter((req) => matchesIntegratorRequestFilters(req, 'in_transit', 'all')).length,
    released: requests.filter((req) => matchesIntegratorRequestFilters(req, 'released', 'all')).length,
    closed: requests.filter((req) => matchesIntegratorRequestFilters(req, 'closed', 'all')).length,
  };
}

export function partitionIntegratorRequests<T extends FilterableIntegratorRequest>(
  requests: readonly T[],
): { readonly open: T[]; readonly history: T[] } {
  return {
    open: requests.filter((req) => isOpenIntegratorRequest(req)),
    history: requests.filter((req) => !isOpenIntegratorRequest(req)),
  };
}
