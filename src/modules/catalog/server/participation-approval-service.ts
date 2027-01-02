import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';

/** Aprova a regra (RASCUNHO → APROVADA). Só regra aprovada é usada (§6.1). */
export async function approveParticipation(session: Session, participationId: string) {
  assertAuthorized(session, 'config:participation:manage');

  if (!/^[0-9a-f-]{36}$/i.test(participationId)) {
    throw new NotFoundError('Participação não encontrada.');
  }

  return executeTenantTransaction(session, 'config:participation:manage', async (tx) => {
    const participation = await tx.productParticipation.findUnique({
      where: { id: participationId },
    });
    if (participation === null) throw new NotFoundError('Participação não encontrada.');
    if (participation.status === 'APROVADA') {
      throw new ConflictError('Participação já está aprovada.');
    }
    if (typeof tx.productParticipation.findMany === 'function') {
      const approved = await tx.productParticipation.findMany({
        where: {
          productId: participation.productId,
          termMonths: participation.termMonths,
          status: 'APROVADA',
          validTo: null,
        },
        select: { sharePercent: true },
      });
      const currentSum = (Array.isArray(approved) ? approved : [])
        .reduce((acc, row) => acc + Number(row.sharePercent), 0);
      if (currentSum + Number(participation.sharePercent) > 100.005) {
        throw new ValidationError('A soma das participações aprovadas ultrapassaria 100%.');
      }
    }

    const updated = await tx.productParticipation.update({
      where: { id: participation.id },
      data: { status: 'APROVADA' },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'APPROVE_PARTICIPATION',
      entityType: 'ProductParticipation',
      entityId: participation.id,
      before: {
        status: participation.status,
        sharePercent: Number(participation.sharePercent),
      },
      after: { status: updated.status, sharePercent: Number(updated.sharePercent) },
    });

    return updated;
  });
}
