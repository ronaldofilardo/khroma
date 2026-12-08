import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import type { Session } from '@/server/session';
import { ConflictError, NotFoundError } from '@/server/errors';

/** Cancela uma solicitação de remessa pendente aberta pelo próprio integrador. */
export async function cancelOwnEquipmentRequest(
  session: Session,
  input: { readonly requestId: string },
) {
  assertAuthorized(session, 'equipment:request');

  return executeTenantTransaction(session, 'equipment:request', async (tx) => {
    const request = await tx.equipmentRequest.findFirst({
      where: { id: input.requestId, requesterOrgId: session.organizationId },
      select: { id: true, status: true },
    });
    if (request === null) throw new NotFoundError('Solicitação não encontrada.');
    if (request.status !== 'PENDENTE') {
      throw new ConflictError('Apenas solicitações pendentes podem ser canceladas.');
    }

    return tx.equipmentRequest.update({
      where: { id: request.id },
      data: { status: 'CANCELADO', resolvedAt: new Date(), updatedBy: session.userId },
    });
  });
}
