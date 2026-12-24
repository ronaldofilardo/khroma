import type { Session } from '@/server/session';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';
import {
  calculateOpenEscalatedQty,
  type OpenEscalationEntry,
} from '../domain/distributor-escalation-balance';
import { canResolveEquipmentRequest } from '../domain/request-rules';

type EscalationOriginRecord = {
  readonly id: string;
  readonly requestCode?: string;
  readonly destination: string;
  readonly targetOrgId: string | null;
  readonly requesterOrgId: string;
  readonly productId: string;
  readonly quantity: number;
  readonly isKit: boolean;
  readonly status: string;
  readonly requesterOrg?: { readonly name: string } | null;
  readonly escalatedRequests?: readonly OpenEscalationEntry[];
  readonly _count?: { readonly fulfillments: number };
};

export async function assertGestorDistributorForEscalation(
  tx: TenantTransaction,
  session: Session,
): Promise<string | undefined> {
  if (session.role !== 'GESTOR') {
    throw new ForbiddenError('Apenas o Gestor Distribuidor pode encaminhar faltantes ao Suporte Central.');
  }
  const org = await tx.organization.findUnique({
    where: { id: session.organizationId },
    select: { isDistributor: true, name: true },
  });
  if (!org?.isDistributor) {
    throw new ForbiddenError('Apenas organizações Gestoras Distribuidoras podem encaminhar solicitações ao Suporte Central.');
  }
  return org.name;
}

export function validateEscalationOrigin(
  existing: EscalationOriginRecord | null | undefined,
  session: Session,
  requestedQty: number,
  expectedProductId?: string,
): EscalationOriginRecord {
  if (!existing) throw new NotFoundError('Solicitação de origem não encontrada.');
  const label = existing.requestCode ? ` (${existing.requestCode})` : '';

  if (existing.status !== 'PENDENTE') {
    throw new ConflictError(`A solicitação${label} já foi resolvida, cancelada ou encaminhada. Atualize a tela.`);
  }
  if (existing.destination === 'SUPORTE_CENTRAL') {
    throw new ValidationError('Solicitações já destinadas ao Suporte Central não podem ser encaminhadas.');
  }
  if (existing.isKit) {
    throw new ValidationError('Solicitações de kit não podem ser encaminhadas diretamente.');
  }
  if (expectedProductId && expectedProductId !== existing.productId) {
    throw new ValidationError('O produto encaminhado deve ser o mesmo da solicitação de origem.');
  }
  if (!canResolveEquipmentRequest(existing, session, 'ATENDIDO')) {
    throw new ForbiddenError(`Você não tem permissão para encaminhar esta solicitação${label}.`);
  }

  const openEscalated = calculateOpenEscalatedQty(existing.escalatedRequests);
  const remaining = Math.max(0, existing.quantity - (existing._count?.fulfillments ?? 0) - openEscalated);
  if (requestedQty > remaining) {
    throw new ValidationError('A quantidade encaminhada excede o saldo pendente da solicitação.');
  }

  return existing;
}
