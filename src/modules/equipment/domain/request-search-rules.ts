export type SearchableRequestRecord = {
  readonly requestCode?: string | null;
  readonly notes?: string | null;
  readonly originRequest?: { readonly requestCode?: string | null } | null;
  readonly escalatedRequests?: ReadonlyArray<{ readonly requestCode?: string | null }>;
  readonly product: { readonly code: string; readonly name: string };
  readonly requesterOrg?: { readonly name: string } | null;
  readonly targetOrg?: { readonly name: string } | null;
  readonly consumerAccount?: { readonly name: string } | null;
  readonly contractItem?: { readonly equipmentKit?: { readonly name?: string | null } | null } | null;
};

export type SearchableInventoryRecord = {
  readonly serialNumber: string;
  readonly activeRequestCode?: string | null;
  readonly originRequestCode?: string | null;
  readonly product: { readonly code: string; readonly name: string };
  readonly batch?: { readonly code: string } | null;
  readonly assignedOrg?: { readonly name: string } | null;
  readonly distributorOrg?: { readonly name: string } | null;
  readonly currentConsumerAccount?: { readonly name: string } | null;
};

function matchesAny(candidates: ReadonlyArray<string | null | undefined>, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return candidates.some((text) => Boolean(text && text.toLowerCase().includes(needle)));
}

export function matchesEquipmentRequestSearch(record: SearchableRequestRecord, query: string): boolean {
  const escalatedCodes = (record.escalatedRequests ?? []).map((entry) => entry.requestCode);
  return matchesAny([
    record.requestCode, record.originRequest?.requestCode, ...escalatedCodes,
    record.product.code, record.product.name, record.requesterOrg?.name,
    record.targetOrg?.name, record.consumerAccount?.name, record.contractItem?.equipmentKit?.name, record.notes,
  ], query);
}

export function matchesInventorySearch(record: SearchableInventoryRecord, query: string): boolean {
  return matchesAny([
    record.serialNumber, record.activeRequestCode, record.originRequestCode,
    record.product.code, record.product.name, record.batch?.code,
    record.assignedOrg?.name, record.distributorOrg?.name, record.currentConsumerAccount?.name,
  ], query);
}
