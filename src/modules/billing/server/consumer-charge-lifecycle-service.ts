import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { releaseBlocks } from '@/modules/billing/server/access-block-service';
import { canCancelCharge } from '@/modules/billing/domain/billing-rules';
import { chargeIdInputSchema } from '@/modules/billing/types';

/** Cancelamento antes do pagamento não gera taxa (Sprint E). */
export async function cancelCharge(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para cancelamento.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, status: true, period: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (!canCancelCharge(charge.status)) {
      throw new ConflictError(
        charge.status === 'PAGA'
          ? 'Cobrança já quitada: cancelamento indisponível.'
          : 'Cobrança já cancelada.',
      );
    }

    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'CANCELADA' },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'CANCEL_CONSUMER_CHARGE',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status, period: charge.period },
      after: { status: updated.status },
    });

    return updated;
  });
}

/** Canal próprio (OWN): o integrador confirma o recebimento manualmente. */
export async function markOwnChargePaid(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:manage');
  assertIntegratorScope(session);

  const parsed = chargeIdInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para quitação.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:manage', async (tx) => {
    const charge = await tx.charge.findFirst({
      where: { id: parsed.data.chargeId, organizationId: session.organizationId, deletedAt: null },
      select: { id: true, status: true, channel: true, consumerAccountId: true, period: true },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (charge.channel !== 'OWN') {
      throw new ValidationError(
        'Canal Asaas: a quitação chega automaticamente pelo webhook.',
        { chargeId: ['Canal Asaas: a quitação chega automaticamente pelo webhook.'] },
      );
    }
    if (charge.status !== 'EMITIDA' && charge.status !== 'VENCIDA') {
      throw new ConflictError('Cobrança não está em aberto.');
    }

    const now = new Date();
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'PAGA', paidAt: now },
    });
    const released = await releaseBlocks(tx, session.organizationId, {
      scope: 'CONTA',
      consumerAccountId: charge.consumerAccountId,
      reason: 'Quitação manual da cobrança de canal próprio.',
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MARK_CHARGE_PAID',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: { status: updated.status, paidAt: now, releasedBlocks: released },
    });

    return updated;
  });
}
