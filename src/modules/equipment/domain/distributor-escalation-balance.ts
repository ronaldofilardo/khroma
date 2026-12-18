export interface OpenEscalationEntry {
  readonly id: string;
  readonly status: string;
  readonly quantity?: number;
  readonly _count?: { readonly fulfillments: number };
}

export interface ShortageRequest {
  readonly id: string;
  readonly status: string;
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly createdAt: Date | string;
  readonly product: { readonly id: string; readonly code: string; readonly name: string };
  readonly requesterOrg?: { readonly id: string; readonly name: string };
  readonly escalatedRequests?: readonly OpenEscalationEntry[];
  readonly _count?: { readonly fulfillments: number };
}

/** Soma unidades ainda pendentes em solicitações escaladas ao Suporte Central. */
export function calculateOpenEscalatedQty(
  escalatedRequests?: readonly OpenEscalationEntry[],
): number {
  if (!escalatedRequests || escalatedRequests.length === 0) return 0;
  return escalatedRequests.reduce((sum, entry) => {
    if (entry.status !== 'PENDENTE') return sum;
    const pending = Math.max(0, (entry.quantity ?? 0) - (entry._count?.fulfillments ?? 0));
    return sum + pending;
  }, 0);
}
