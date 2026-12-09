export type RequestFulfillmentLink = {
  readonly request?: {
    readonly id?: string;
    readonly requestCode: string;
    readonly originRequest?: {
      readonly id?: string;
      readonly requestCode: string;
    } | null;
  } | null;
};

export type ActiveRequestCodes = {
  readonly activeRequestCode: string | null;
  readonly originRequestCode: string | null;
};

const CLOSED_CYCLE_STATUSES = new Set(['EM_ESTOQUE', 'BAIXADO']);

/**
 * Resolve o código do pedido ativo vinculado ao equipamento no ciclo atual.
 * Equipamentos devolvidos ao estoque central ou baixados não exibem pedido de ciclo encerrado.
 */
export function resolveActiveRequestCodes(
  status: string,
  fulfillments?: readonly RequestFulfillmentLink[] | null,
): ActiveRequestCodes {
  if (CLOSED_CYCLE_STATUSES.has(status)) {
    return { activeRequestCode: null, originRequestCode: null };
  }
  const latestRequest = fulfillments?.[0]?.request;
  if (!latestRequest) {
    return { activeRequestCode: null, originRequestCode: null };
  }
  return {
    activeRequestCode: latestRequest.requestCode,
    originRequestCode: latestRequest.originRequest?.requestCode ?? null,
  };
}
