import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { assertSupportScope } from '@/modules/billing/server/integrator-scope';
import { toNumber } from '@/modules/billing/server/amount';
import { computeRescissionPenalty } from '@/modules/billing/domain/comodato-rescission-rules';
import { getWithdrawalTransitionError, isWithdrawalOverdue, type WithdrawalStatus } from '@/modules/billing/domain/comodato-withdrawal-rules';
import { notifyComodatoWithdrawalResolved } from './billing-comodato-notifications';

const penaltySchema = z.object({
  withdrawalId: z.string().uuid('Retirada inválida.'),
  reason: z.string().trim().max(300).optional(),
});

/**
 * Aplica multa rescisória de 20% (100% Khroma, fora da distribuição) após 30 dias
 * sem devolução/reinstalação. A propriedade do equipamento permanece retida.
 */
export async function applyWithdrawalPenalty(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'closing:emit');
  assertSupportScope(session);

  const parsed = penaltySchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para multa rescisória.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'closing:emit', async (tx) => {
    const withdrawal = await tx.comodatoWithdrawal.findUnique({
      where: { id: parsed.data.withdrawalId },
      select: { id: true, organizationId: true, managerId: true, status: true, returnDeadlineAt: true, remainingInstallments: true, installmentAmount: true },
    });
    if (withdrawal === null) throw new NotFoundError('Retirada não encontrada.');

    const error = getWithdrawalTransitionError(withdrawal.status as WithdrawalStatus, 'PENALTY');
    if (error !== null) throw new ConflictError(error);

    const now = new Date();
    if (!isWithdrawalOverdue(withdrawal.returnDeadlineAt, now)) {
      throw new ConflictError('O prazo de 30 dias ainda não venceu.');
    }

    const penalty = computeRescissionPenalty({
      remainingInstallments: withdrawal.remainingInstallments,
      installmentAmount: toNumber(withdrawal.installmentAmount),
    });
    const penaltyReason = parsed.data.reason ?? 'Prazo de 30 dias expirado sem devolução ou reinstalação.';

    let updated;
    try {
      updated = await tx.comodatoWithdrawal.update({
        where: { id: withdrawal.id, status: 'AGUARDANDO_DESTINO' },
        data: {
          status: 'MULTA_APLICADA',
          penaltyAmount: penalty.penaltyAmount,
          penaltyAppliedAt: now,
          penaltyReason,
          updatedBy: session.userId,
        },
      });
    } catch (err) {
      if (isRecordNotFoundError(err)) throw new ConflictError('Retirada já foi alterada concorrentemente.');
      throw err;
    }

    await recordAudit(tx, session.userId, withdrawal.organizationId, {
      action: 'APPLY_COMODATO_RESCISSION_PENALTY', entityType: 'ComodatoWithdrawal', entityId: withdrawal.id,
      before: { status: withdrawal.status },
      after: { status: 'MULTA_APLICADA', penaltyAmount: penalty.penaltyAmount, remainingBalance: penalty.remainingBalance, hardwareOwnershipRetained: penalty.hardwareOwnershipRetained },
    });
    await notifyComodatoWithdrawalResolved(tx, { withdrawalId: withdrawal.id, organizationId: withdrawal.organizationId, managerId: withdrawal.managerId, actorId: session.userId });
    return { ...updated, ...penalty };
  });
}
