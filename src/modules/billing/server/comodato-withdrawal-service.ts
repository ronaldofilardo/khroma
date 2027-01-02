import { z } from 'zod';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { toNumber } from '@/modules/billing/server/amount';
import { sumAmounts } from '@/modules/billing/domain/billing-rules';
import { roundAmount } from '@/modules/billing/domain/decimal-rules';
import { computeReturnDeadline } from '@/modules/billing/domain/comodato-withdrawal-rules';
import type { EquipmentStatus } from '@/modules/equipment/domain/equipment-status';
import { loadWithdrawableComodato } from './comodato-withdrawal-loader';
import { cancelWithdrawalOpenInstallments } from './comodato-withdrawal-effects';
import { syncWithdrawalInventoryAndContracts } from './comodato-withdrawal-sync';
import { notifyComodatoWithdrawalStarted } from './billing-comodato-notifications';

const startWithdrawalSchema = z.object({
  inventoryId: z.string().uuid('Equipamento inválido.'),
  reason: z.string().trim().max(300).optional(),
});

/** Retira equipamento do cliente final, pausa parcelas futuras e abre janela de 30 dias. */
export async function startComodatoWithdrawal(session: Session, rawInput: unknown) {
  const permission = session.scope === 'INTEGRADOR' ? 'billing:manage' : 'equipment:return';
  assertAuthorized(session, permission);
  const parsed = startWithdrawalSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para retirada de comodato.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, permission, async (tx) => {
    const { inventory, activeLink } = await loadWithdrawableComodato(tx, session, parsed.data.inventoryId);
    const charge = activeLink.comodatoCharge;
    const openInstallments = charge.installments.filter(
      (entry) => entry.status === 'EMITIDA' || entry.status === 'VENCIDA',
    );
    const now = new Date();
    const returnDeadlineAt = computeReturnDeadline(now);

    await cancelWithdrawalOpenInstallments(
      tx,
      charge.id,
      charge.installments.map((entry) => entry.status),
      session.userId,
    );
    await tx.comodatoChargeInventory.update({
      where: { id: activeLink.id },
      data: { status: 'RELEASED', replacedAt: now },
    });
    await tx.equipmentInventory.update({
      where: { id: inventory.id },
      data: { status: 'CONSIGNADO_INTEGRADOR', activationStatus: 'DESATIVADO', currentConsumerAccountId: null, updatedBy: session.userId },
    });
    await syncWithdrawalInventoryAndContracts(tx, {
      organizationId: charge.organizationId,
      inventoryId: inventory.id,
      serialNumber: inventory.serialNumber,
      previousStatus: inventory.status as EquipmentStatus,
      contractItemId: charge.contractItemId,
      actorUserId: session.userId,
      reason: parsed.data.reason ?? 'Retirada de equipamento em comodato.',
    });

    const totalRemaining = sumAmounts(openInstallments.map((entry) => toNumber(entry.amount)));
    const effectiveInstallmentAmount =
      openInstallments.length > 0 ? roundAmount(totalRemaining / openInstallments.length) : 0;
    const withdrawal = await tx.comodatoWithdrawal.create({
      data: {
        organizationId: charge.organizationId,
        managerId: charge.managerId,
        inventoryId: inventory.id,
        comodatoChargeId: charge.id,
        consumerAccountId: charge.consumerAccountId ?? inventory.currentConsumerAccountId,
        status: 'AGUARDANDO_DESTINO',
        remainingInstallments: openInstallments.length,
        installmentAmount: effectiveInstallmentAmount,
        withdrawnAt: now,
        returnDeadlineAt,
        createdBy: session.userId,
        updatedBy: session.userId,
      },
    });

    await recordAudit(tx, session.userId, charge.organizationId, {
      action: 'START_COMODATO_WITHDRAWAL',
      entityType: 'ComodatoWithdrawal',
      entityId: withdrawal.id,
      after: {
        inventoryId: inventory.id,
        serialNumber: inventory.serialNumber,
        remainingInstallments: openInstallments.length,
        returnDeadlineAt,
        reason: parsed.data.reason ?? null,
      },
    });
    await notifyComodatoWithdrawalStarted(tx, {
      withdrawalId: withdrawal.id, organizationId: charge.organizationId, managerId: charge.managerId,
      serialNumber: inventory.serialNumber, actorId: session.userId,
    });
    return withdrawal;
  });
}
