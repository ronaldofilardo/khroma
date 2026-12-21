import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { getWithdrawalTransitionError, type WithdrawalStatus } from '@/modules/billing/domain/comodato-withdrawal-rules';
import { applyReturnedWithdrawalInventory } from './comodato-withdrawal-effects';
import { notifyComodatoWithdrawalResolved } from './billing-comodato-notifications';

const returnWithdrawalSchema = z.object({
  withdrawalId: z.string().uuid('Retirada inválida.'),
});

/** Registra devolução física do hardware retirado (inclusive após multa aplicada). */
export async function resolveWithdrawalAsReturned(session: Session, rawInput: unknown) {
  const permission = session.scope === 'INTEGRADOR' ? 'billing:manage' : 'equipment:return';
  assertAuthorized(session, permission);
  const parsed = returnWithdrawalSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para devolução.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, permission, async (tx) => {
    const withdrawal = await tx.comodatoWithdrawal.findUnique({
      where: { id: parsed.data.withdrawalId },
      select: { id: true, organizationId: true, managerId: true, inventoryId: true, status: true },
    });
    if (withdrawal === null) throw new NotFoundError('Retirada não encontrada.');
    if (session.scope === 'INTEGRADOR' && withdrawal.organizationId !== session.organizationId) {
      throw new ForbiddenError('Retirada não pertence a este integrador.');
    }

    const error = getWithdrawalTransitionError(withdrawal.status as WithdrawalStatus, 'RETURN');
    if (error !== null) throw new ConflictError(error);

    const now = new Date();
    let updated;
    try {
      updated = await tx.comodatoWithdrawal.update({
        where: { id: withdrawal.id, status: { in: ['AGUARDANDO_DESTINO', 'MULTA_APLICADA'] } },
        data: { status: 'DEVOLVIDO', resolvedAt: now, updatedBy: session.userId },
      });
    } catch (err) {
      if (isRecordNotFoundError(err)) throw new ConflictError('Retirada já foi encerrada concorrentemente.');
      throw err;
    }
    await applyReturnedWithdrawalInventory(tx, session, {
      organizationId: withdrawal.organizationId,
      inventoryId: withdrawal.inventoryId,
    });

    await recordAudit(tx, session.userId, withdrawal.organizationId, {
      action: 'RESOLVE_WITHDRAWAL_RETURNED',
      entityType: 'ComodatoWithdrawal',
      entityId: withdrawal.id,
      before: { status: withdrawal.status },
      after: { status: 'DEVOLVIDO', resolvedAt: now },
    });
    await notifyComodatoWithdrawalResolved(tx, {
      withdrawalId: withdrawal.id, organizationId: withdrawal.organizationId,
      managerId: withdrawal.managerId, actorId: session.userId,
    });
    return updated;
  });
}
