export type DispatchShipmentStatus = 'PENDENTE' | 'EM_TRANSITO' | 'ENTREGUE' | 'RECUSADO' | 'CANCELADO';
export type DispatchRecipientFilter = 'ALL' | 'DISTRIBUTOR' | 'INTEGRATOR';

export type DispatchStatusTarget = {
  readonly requestCode?: string | null;
  readonly status: string;
  readonly notes?: string | null;
  readonly createdAt: Date | string;
  readonly product: { readonly code: string; readonly name: string };
  readonly requesterOrg?: { readonly name: string; readonly isDistributor?: boolean } | null;
  readonly consumerAccount?: { readonly name: string } | null;
  readonly originRequest?: { readonly requestCode?: string | null; readonly requesterOrg?: { readonly name: string } | null } | null;
  readonly fulfillments?: readonly { readonly inventory: { readonly serialNumber: string; readonly status: string } }[];
  readonly dispatchInvoiceNumbers?: readonly string[];
};

export type DispatchFilterInput = {
  readonly searchQuery: string;
  readonly shipmentStatus: 'ALL' | DispatchShipmentStatus;
  readonly recipientType: DispatchRecipientFilter;
  readonly periodDays: number;
  readonly withoutInvoiceOnly: boolean;
  readonly referenceNowMs?: number;
};

export function resolveDispatchShipmentStatus(req: DispatchStatusTarget): DispatchShipmentStatus {
  if (req.status === 'PENDENTE' || req.status === 'RECUSADO' || req.status === 'CANCELADO') return req.status;
  const transitStatus = req.requesterOrg?.isDistributor ? 'EM_TRANSITO_GESTOR' : 'EM_TRANSITO_INTEGRADOR';
  const inTransit = (req.fulfillments ?? []).some((entry) => entry.inventory.status === transitStatus);
  return inTransit ? 'EM_TRANSITO' : 'ENTREGUE';
}

export function isDispatchedWithoutInvoice(req: DispatchStatusTarget): boolean {
  return req.status === 'ATENDIDO' && (req.dispatchInvoiceNumbers?.length ?? 0) === 0;
}

export function computeSuporteDispatchSummary(requests: readonly DispatchStatusTarget[]) {
  return {
    pending: requests.filter((req) => req.status === 'PENDENTE').length,
    dispatchedWithoutInvoice: requests.filter(isDispatchedWithoutInvoice).length,
    inTransit: requests.filter((req) => resolveDispatchShipmentStatus(req) === 'EM_TRANSITO').length,
    delivered: requests.filter((req) => resolveDispatchShipmentStatus(req) === 'ENTREGUE').length,
  };
}

function matchesSearchText(req: DispatchStatusTarget, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const serials = (req.fulfillments ?? []).map((entry) => entry.inventory.serialNumber);
  const fields = [req.requestCode, req.originRequest?.requestCode, req.originRequest?.requesterOrg?.name, req.requesterOrg?.name, req.consumerAccount?.name, req.product.code, req.product.name, req.notes, ...(req.dispatchInvoiceNumbers ?? []), ...serials];
  return fields.some((text) => Boolean(text && text.toLowerCase().includes(needle)));
}

export function matchesSuporteDispatchFilters(req: DispatchStatusTarget, filter: DispatchFilterInput): boolean {
  const matchesStatus = filter.shipmentStatus === 'ALL' || resolveDispatchShipmentStatus(req) === filter.shipmentStatus;
  const matchesNf = !filter.withoutInvoiceOnly || isDispatchedWithoutInvoice(req);
  const isDist = Boolean(req.requesterOrg?.isDistributor);
  const matchesRecipient = filter.recipientType === 'ALL' || (filter.recipientType === 'DISTRIBUTOR' ? isDist : !isDist);
  const cutoff = (filter.referenceNowMs ?? Date.now()) - filter.periodDays * 86_400_000;
  const matchesPeriod = filter.periodDays <= 0 || new Date(req.createdAt).getTime() >= cutoff;
  return matchesStatus && matchesNf && matchesRecipient && matchesPeriod && matchesSearchText(req, filter.searchQuery);
}
