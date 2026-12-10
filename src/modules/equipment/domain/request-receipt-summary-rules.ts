const RECEIVED_STATUSES = new Set([
  'CONSIGNADO_INTEGRADOR',
  'INSTALADO',
  'RMA_DEFEITO',
  'BAIXADO',
]);

export type RequestCoverageStatus = 'AGUARDANDO' | 'EM_TRANSITO' | 'PARCIAL' | 'COMPLETO';

export type RequestSerialEntry = {
  readonly serialNumber: string;
  readonly status: string;
};

export type RequestReceiptInput = {
  readonly quantity: number;
  readonly isKit?: boolean;
  readonly fulfillments?: readonly { readonly inventory: RequestSerialEntry }[];
  readonly _count?: { readonly fulfillments: number };
};

export type RequestReceiptSummary = {
  readonly requestedQuantity: number;
  readonly dispatchedCount: number;
  readonly inTransitCount: number;
  readonly inHandsCount: number;
  readonly receivedCount: number;
  readonly isKit: boolean;
  readonly coverageStatus: RequestCoverageStatus;
  readonly serials: readonly RequestSerialEntry[];
};

function resolveCoverageStatus(
  requestedQuantity: number,
  receivedCount: number,
  inTransitCount: number,
): RequestCoverageStatus {
  if (requestedQuantity > 0 && receivedCount >= requestedQuantity) return 'COMPLETO';
  if (receivedCount > 0) return 'PARCIAL';
  if (inTransitCount > 0) return 'EM_TRANSITO';
  return 'AGUARDANDO';
}

export function summarizeRequestReceipt(request: RequestReceiptInput): RequestReceiptSummary {
  const serials = (request.fulfillments ?? []).map((entry) => entry.inventory);
  const dispatchedCount = serials.length > 0 ? serials.length : (request._count?.fulfillments ?? 0);
  const inTransitCount = serials.filter((entry) => entry.status === 'EM_TRANSITO_INTEGRADOR').length;
  const inHandsCount = serials.filter((entry) => entry.status === 'CONSIGNADO_INTEGRADOR').length;
  const receivedCount = serials.filter((entry) => RECEIVED_STATUSES.has(entry.status)).length;

  return {
    requestedQuantity: request.quantity,
    dispatchedCount,
    inTransitCount,
    inHandsCount,
    receivedCount,
    isKit: Boolean(request.isKit),
    coverageStatus: resolveCoverageStatus(request.quantity, receivedCount, inTransitCount),
    serials,
  };
}
