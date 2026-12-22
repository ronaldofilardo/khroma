export type AllocatableDemandRequest = {
  readonly requestId: string;
  readonly unallocatedQuantity: number;
  readonly createdAt: Date;
  readonly priorityRank?: number;
};

export type PlannedAllocationSlot = {
  readonly equipmentRequestId: string;
  readonly priorityRank: number;
};

/** Ordena pedidos pendentes por prioridade manual e depois FIFO (mais antigo primeiro). */
export function sortDemandRequestsFifo(
  requests: readonly AllocatableDemandRequest[],
): AllocatableDemandRequest[] {
  return [...requests].sort((left, right) => {
    const rankDiff = (left.priorityRank ?? 0) - (right.priorityRank ?? 0);
    if (rankDiff !== 0) return rankDiff;
    const timeDiff = left.createdAt.getTime() - right.createdAt.getTime();
    if (timeDiff !== 0) return timeDiff;
    return left.requestId.localeCompare(right.requestId);
  });
}

/** Gera 1 slot de alocação por unidade pedida, até o limite da linha do pedido ao fornecedor. */
export function planUnitAllocationsForLine(
  requests: readonly AllocatableDemandRequest[],
  lineQuantity: number,
): PlannedAllocationSlot[] {
  const sorted = sortDemandRequestsFifo(requests);
  const slots: PlannedAllocationSlot[] = [];
  for (const req of sorted) {
    const needed = Math.max(0, req.unallocatedQuantity);
    for (let idx = 0; idx < needed && slots.length < lineQuantity; idx += 1) {
      slots.push({
        equipmentRequestId: req.requestId,
        priorityRank: req.priorityRank ?? 0,
      });
    }
    if (slots.length >= lineQuantity) break;
  }
  return slots;
}
