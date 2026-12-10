import type { EquipmentRequestStatus } from './request-status';

export type RequestStatusTone = 'amber' | 'emerald' | 'red' | 'slate' | 'indigo';

export type RequestStatusDisplay = {
  readonly label: string;
  readonly tone: RequestStatusTone;
};

const REQUEST_STATUS_DISPLAY_MAP: Record<EquipmentRequestStatus, RequestStatusDisplay> = {
  PENDENTE: { label: 'Pendente', tone: 'amber' },
  ATENDIDO: { label: 'Liberado', tone: 'emerald' },
  RECUSADO: { label: 'Não liberado', tone: 'red' },
  CANCELADO: { label: 'Cancelado', tone: 'slate' },
  ENCAMINHADO_SUPORTE: { label: 'Encaminhado ao Suporte', tone: 'indigo' },
};

/** Separa solicitações pendentes, encaminhadas ao Suporte e resolvidas. */
export function partitionEquipmentRequests<T extends { readonly status: EquipmentRequestStatus }>(
  requests: readonly T[],
): { readonly pending: readonly T[]; readonly escalated: readonly T[]; readonly history: readonly T[] } {
  const pending: T[] = [];
  const escalated: T[] = [];
  const history: T[] = [];

  for (const req of requests) {
    if (req.status === 'PENDENTE') {
      pending.push(req);
    } else if (req.status === 'ENCAMINHADO_SUPORTE') {
      escalated.push(req);
    } else {
      history.push(req);
    }
  }

  return { pending, escalated, history };
}

/** Retorna rótulo amigável e tom semântico para cada status de solicitação. */
export function getRequestStatusDisplay(status: EquipmentRequestStatus): RequestStatusDisplay {
  return REQUEST_STATUS_DISPLAY_MAP[status];
}
