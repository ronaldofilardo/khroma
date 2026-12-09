import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { releaseAccountBlockWhenFullyPaid } from '@/modules/billing/server/activation-unlock';
import { activateServicesForCharge } from '@/modules/billing/server/service-activation-service';
import { countPriorPaidCharges } from '@/modules/billing/server/prior-paid-charges';
import { isActivationCharge } from '@/modules/billing/domain/activation-charge-rules';
import { chargeIdInputSchema } from '@/modules/billing/types';

/**
 * Canal próprio (OWN) dos ciclos seguintes: o integrador confirma o
 * recebimento manualmente. A 1ª licença não passa por aqui — ela segue o
 * fluxo manual de duas etapas (relato do integrador + confirmação do SUPORTE).
 */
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
      select: {
        id: true,
        status: true,
        channel: true,
        consumerAccountId: true,
        period: true,
        organizationId: true,
        split: true,
      },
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

    const priorPaidChargesCount = await countPriorPaidCharges(
      tx,
      charge.consumerAccountId,
      charge.id,
    );
    if (isActivationCharge({ priorPaidChargesCount, split: charge.split })) {
      throw new ConflictError(
        'A 1ª licença segue o fluxo manual: informe o pagamento para o SUPORTE confirmar a ativação.',
      );
    }

    const now = new Date();
    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'PAGA', paidAt: now },
    });
    const released = await releaseAccountBlockWhenFullyPaid(tx, {
      organizationId: session.organizationId,
      consumerAccountId: charge.consumerAccountId,
      excludeChargeId: charge.id,
      reason: 'Quitação manual da cobrança de canal próprio.',
    });
    const activation = await activateServicesForCharge(
      tx,
      charge,
      'INTEGRADOR_OWN',
      null,
      session.userId,
    );

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'MARK_CHARGE_PAID',
      entityType: 'Charge',
      entityId: charge.id,
      before: { status: charge.status },
      after: {
        status: updated.status,
        paidAt: now,
        releasedBlocks: released,
        activatedItems: activation.activatedCount,
      },
    });

    return updated;
  });
}
