import {
  resolveDispatchShipmentStatus,
  type DispatchShipmentStatus,
  type DispatchStatusTarget,
} from './suporte-dispatch-status-rules';

/** Prioridade: PENDENTE > EM_TRANSITO > ENTREGUE > RECUSADO > CANCELADO. */
export function resolveGroupShipmentStatus(
  requests: readonly DispatchStatusTarget[],
): DispatchShipmentStatus {
  if (requests.length === 0) return 'PENDENTE';
  const statuses = requests.map(resolveDispatchShipmentStatus);
  if (statuses.includes('PENDENTE')) return 'PENDENTE';
  if (statuses.includes('EM_TRANSITO')) return 'EM_TRANSITO';
  if (statuses.includes('ENTREGUE')) return 'ENTREGUE';
  if (statuses.includes('RECUSADO')) return 'RECUSADO';
  return 'CANCELADO';
}

export function hasGroupMissingInvoice(
  requests: readonly DispatchStatusTarget[],
): boolean {
  return requests.some(
    (req) => req.status === 'ATENDIDO' && (req.dispatchInvoiceNumbers?.length ?? 0) === 0,
  );
}
