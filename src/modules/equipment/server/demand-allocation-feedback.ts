import type { Session } from '@/server/session';
import { hasRolePermission } from '@/server/role-permissions';

export type ScanAllocationFeedback = {
  readonly allocationId: string;
  readonly requestCode: string;
  readonly destinationLabel: string;
};

type AllocationRequestTarget = {
  readonly requestCode: string;
  readonly requesterOrg?: { readonly name: string; readonly isDistributor: boolean; readonly manager: { readonly name: string } | null };
  readonly consumerAccount?: { readonly name: string } | null;
  readonly originRequest?: {
    readonly requesterOrg: { readonly name: string; readonly manager: { readonly name: string } | null };
    readonly consumerAccount: { readonly name: string } | null;
  } | null;
};

type DestinationNames = { readonly gestor: string; readonly integrador: string; readonly cliente: string };

function resolveOriginNames(req: AllocationRequestTarget, origin: NonNullable<AllocationRequestTarget['originRequest']>): DestinationNames {
  return {
    gestor: origin.requesterOrg.manager?.name ?? 'Suporte',
    integrador: origin.requesterOrg.name,
    cliente: origin.consumerAccount?.name ?? req.consumerAccount?.name ?? 'Estoque',
  };
}

function resolveRequesterNames(req: AllocationRequestTarget): DestinationNames {
  const requester = req.requesterOrg;
  const managerName = requester?.manager?.name;
  const gestor = requester?.isDistributor ? requester.name : managerName ?? 'Suporte';
  const integrador = requester?.isDistributor ? 'Estoque do Gestor' : requester?.name ?? 'Estoque';
  return { gestor, integrador, cliente: req.consumerAccount?.name ?? 'Estoque' };
}

function resolveDestinationNames(req: AllocationRequestTarget): DestinationNames {
  return req.originRequest
    ? resolveOriginNames(req, req.originRequest)
    : resolveRequesterNames(req);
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
