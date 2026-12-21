import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { isRecordNotFoundError } from '@/server/persistence-errors';
import type { Session } from '@/server/session';
import { emitComodatoChargeInTx } from './comodato-charge-service';
import { canSimulateAsaasBoleto } from './asaas-charge-creator';
import { emitAsaasBoletosForComodato } from './comodato-asaas-emitter';
import { getWithdrawalTransitionError, isWithdrawalOverdue, type WithdrawalStatus } from '@/modules/billing/domain/comodato-withdrawal-rules';
import { validateAndSyncReinstalledHardware } from './comodato-withdrawal-effects';
import { notifyComodatoWithdrawalResolved } from './billing-comodato-notifications';

const reinstallWithdrawalSchema = z.object({
  withdrawalId: z.string().uuid('Retirada inválida.'),
  consumerAccountId: z.string().uuid('Conta consumidora inválida.'),
  contractItemId: z.string().uuid('Item de contrato inválido.'),
});

/** Reinstala em novo cliente reiniciando o comodato em 1/N (fornecedora segue recebendo). */
export async function resolveWithdrawalAsReinstalled(session: Session, rawInput: unknown) {
  const permission = session.scope === 'INTEGRADOR' ? 'billing:manage' : 'equipment:return';
  assertAuthorized(session, permission);
  const parsed = reinstallWithdrawalSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para reinstalação.', parsed.error.flatten().fieldErrors);
  }

  const updated = await executeTenantTransaction(session, permission, async (tx) => {
    const withdrawal = await tx.comodatoWithdrawal.findUnique({
      where: { id: parsed.data.withdrawalId },
      select: { id: true, organizationId: true, managerId: true, inventoryId: true, status: true, returnDeadlineAt: true, inventory: { select: { productId: true } } },
    });
    if (withdrawal === null) throw new NotFoundError('Retirada não encontrada.');
    if (session.scope === 'INTEGRADOR' && withdrawal.organizationId !== session.organizationId) {
      throw new ForbiddenError('Retirada não pertence a este integrador.');
    }

    const error = getWithdrawalTransitionError(withdrawal.status as WithdrawalStatus, 'REINSTALL');
    if (error !== null) throw new ConflictError(error);

    const now = new Date();
    if (isWithdrawalOverdue(withdrawal.returnDeadlineAt, now)) {
      throw new ConflictError('Prazo de 30 dias encerrado para reinstalação.');
    }

    const destinationAccount = await tx.consumerAccount.findFirst({
      where: { id: parsed.data.consumerAccountId, organizationId: withdrawal.organizationId, deletedAt: null },
      select: { id: true, contractTermMonths: true },
    });
    if (destinationAccount === null) {
      throw new NotFoundError('Conta consumidora de destino não encontrada.');
    }

    const newChargeId = await emitComodatoChargeInTx(tx, {
      payerOrgId: withdrawal.organizationId,
      managerId: withdrawal.managerId,
      consumerAccountId: destinationAccount.id,
      contractItemId: parsed.data.contractItemId,
      inventoryId: withdrawal.inventoryId,
      productId: withdrawal.inventory.productId,
      quantity: 1,
      actorId: session.userId,
      now,
    });
    if (!newChargeId) {
      throw new ConflictError('Não foi possível emitir o novo comodato para este prazo/produto.');
    }

    const termMonths = destinationAccount.contractTermMonths ?? 24;
    await validateAndSyncReinstalledHardware(tx, session, {
      withdrawalOrgId: withdrawal.organizationId,
      destinationAccountId: destinationAccount.id,
      contractItemId: parsed.data.contractItemId,
      inventoryId: withdrawal.inventoryId,
      termMonths,
      now,
    });

    let updated;
    try {
      updated = await tx.comodatoWithdrawal.update({
        where: { id: withdrawal.id, status: 'AGUARDANDO_DESTINO' },
        data: { status: 'REINSTALADO', reinstalledComodatoChargeId: newChargeId, resolvedAt: now, updatedBy: session.userId },
      });
    } catch (err) {
      if (isRecordNotFoundError(err)) throw new ConflictError('Retirada já foi alterada concorrentemente.');
      throw err;
    }

    await recordAudit(tx, session.userId, withdrawal.organizationId, {
      action: 'RESOLVE_WITHDRAWAL_REINSTALLED', entityType: 'ComodatoWithdrawal', entityId: withdrawal.id,
      before: { status: withdrawal.status },
      after: { status: 'REINSTALADO', reinstalledComodatoChargeId: newChargeId, consumerAccountId: parsed.data.consumerAccountId },
    });
    await notifyComodatoWithdrawalResolved(tx, { withdrawalId: withdrawal.id, organizationId: withdrawal.organizationId, managerId: withdrawal.managerId, actorId: session.userId });
    return updated;
  });
  if (!canSimulateAsaasBoleto() && updated.reinstalledComodatoChargeId) {
    await emitAsaasBoletosForComodato(updated.reinstalledComodatoChargeId);
  }
  return updated;
}
