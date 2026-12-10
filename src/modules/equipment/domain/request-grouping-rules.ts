export type GroupableEquipmentRequest = {
  readonly id: string;
  readonly quantity: number;
  readonly status: string;
  readonly consumerAccountId?: string | null;
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly requesterOrg?: { readonly id: string } | null;
  readonly contractItem?: { readonly equipmentKitId?: string | null; readonly equipmentKit?: { readonly name: string } | null } | null;
  readonly fulfillments?: readonly { readonly inventory: { readonly serialNumber: string } }[];
  readonly _count?: { readonly fulfillments: number };
};

export type EquipmentRequestGroup<T extends GroupableEquipmentRequest> = {
  readonly groupKey: string;
  readonly title: string;
  readonly isKitGroup: boolean;
  readonly totalUnits: number;
  readonly pendingUnits: number;
  readonly fulfilledUnits: number;
  readonly serialNumbers: readonly string[];
  readonly requests: readonly T[];
};

function resolveGroupKey(request: GroupableEquipmentRequest): string {
  const kitId = request.contractItem?.equipmentKitId;
  if (kitId) return `kit:${kitId}`;
  return `acc:${request.consumerAccountId ?? request.requesterOrg?.id ?? 'none'}:${request.product.id}:${request.status}`;
}

function summarizeGroup<T extends GroupableEquipmentRequest>(groupKey: string, entries: readonly T[]): EquipmentRequestGroup<T> {
  const first = entries[0];
  const isKitGroup = Boolean(first?.contractItem?.equipmentKitId);
  const totalUnits = entries.reduce((sum, req) => sum + req.quantity, 0);
  const fulfilledUnits = entries.reduce(
    (sum, req) => sum + Math.min(req.quantity, req._count?.fulfillments ?? (req.status === 'ATENDIDO' ? req.quantity : 0)),
    0,
  );
  const serialNumbers = [...new Set(entries.flatMap((req) => (req.fulfillments ?? []).map((entry) => entry.inventory.serialNumber).filter(Boolean)))];
  const title = isKitGroup
    ? `Kit — ${first?.contractItem?.equipmentKit?.name ?? first?.product.name ?? 'Equipamentos'}`
    : `${first?.product.code ?? ''} — ${first?.product.name ?? ''}`;
  return { groupKey, title, isKitGroup, totalUnits, pendingUnits: Math.max(0, totalUnits - fulfilledUnits), fulfilledUnits, serialNumbers, requests: entries };
}

export function groupEquipmentRequests<T extends GroupableEquipmentRequest>(requests: readonly T[]): EquipmentRequestGroup<T>[] {
  const grouped = new Map<string, T[]>();
  for (const request of requests) {
    const key = resolveGroupKey(request);
    const bucket = grouped.get(key) ?? [];
    bucket.push(request);
    grouped.set(key, bucket);
  }
  return Array.from(grouped.entries()).map(([groupKey, entries]) => summarizeGroup(groupKey, entries));
}
