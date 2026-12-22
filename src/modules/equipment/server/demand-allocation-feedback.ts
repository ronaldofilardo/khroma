import type { Session } from '@/server/session';
import { hasRolePermission } from '@/server/role-permissions';

export type ScanAllocationFeedback = {
  readonly allocationId: string;
  readonly requestCode: string;
  readonly destinationLabel: string;
};

type AllocationRequestTarget = {
  readonly requestCode: string;
  readonly requesterOrg: { readonly name: string; readonly isDistributor: boolean; readonly manager: { readonly name: string } | null };
  readonly consumerAccount: { readonly name: string } | null;
  readonly originRequest: {
    readonly requesterOrg: { readonly name: string; readonly manager: { readonly name: string } | null };
    readonly consumerAccount: { readonly name: string } | null;
  } | null;
};

function resolveDestinationNames(req: AllocationRequestTarget): { gestor: string; integrador: string; cliente: string } {
  const origin = req.originRequest;
  if (origin) {
    return {
      gestor: origin.requesterOrg.manager?.name ?? 'Suporte',
      integrador: origin.requesterOrg.name,
      cliente: origin.consumerAccount?.name ?? req.consumerAccount?.name ?? 'Estoque',
    };
  }
  const gestor = req.requesterOrg.isDistributor
    ? req.requesterOrg.name
    : (req.requesterOrg.manager?.name ?? 'Suporte');
  const integrador = req.requesterOrg.isDistributor ? 'Estoque do Gestor' : req.requesterOrg.name;
  const cliente = req.consumerAccount?.name ?? 'Estoque';
  return { gestor, integrador, cliente };
}

/**
 * Formata feedback pós-bipagem respeitando RBAC (B-03).
 * ESTOQUISTA não recebe nome de cliente final, integrador ou gestor (sem PII).
 */
export function buildScanAllocationFeedback(
  session: Session,
  allocationId: string,
  req: AllocationRequestTarget,
): ScanAllocationFeedback {
  const canReadPii = hasRolePermission(session.role, 'equipment:stock-read');
  if (!canReadPii) {
    return {
      allocationId,
      requestCode: req.requestCode,
      destinationLabel: `Reservado — Pedido ${req.requestCode} (separar para expedição)`,
    };
  }
  const { gestor, integrador, cliente } = resolveDestinationNames(req);
  return {
    allocationId,
    requestCode: req.requestCode,
    destinationLabel: `Vai para ${gestor} / ${integrador} / ${cliente} (${req.requestCode})`,
  };
}
