export type RequestFulfillmentOutcome = {
  readonly isPartial: boolean;
  readonly nextStatus: 'PENDENTE' | 'ATENDIDO';
  readonly remainingQuantity: number;
  readonly dispatchedCount: number;
  readonly note: string;
};

export function calculateRequestFulfillment(
  requestedQuantity: number,
  dispatchedCount: number,
  serialList: string,
  previousNotes?: string | null,
): RequestFulfillmentOutcome {
  if (dispatchedCount <= 0) {
    throw new Error('A quantidade despachada deve ser maior que zero.');
  }

  const isPartial = dispatchedCount < requestedQuantity;
  const remainingQuantity = Math.max(0, requestedQuantity - dispatchedCount);
  const prefix = previousNotes ? `${previousNotes} | ` : '';

  if (isPartial) {
    return {
      isPartial: true,
      nextStatus: 'PENDENTE',
      remainingQuantity,
      dispatchedCount,
      note: `${prefix}Despacho parcial de ${dispatchedCount} un (S/N: ${serialList}). Saldo restante: ${remainingQuantity} un.`,
    };
  }

  return {
    isPartial: false,
    nextStatus: 'ATENDIDO',
    remainingQuantity: 0,
    dispatchedCount,
    note: `${prefix}Despachado(s) ${dispatchedCount} totem(s) (S/N: ${serialList})`,
  };
}
