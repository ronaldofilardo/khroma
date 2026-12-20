import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import type { Session } from '@/server/session';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { canCancelCharge } from '@/modules/billing/domain/billing-rules';
import { cancelComodatoDraftsForActivationChargeInTx } from '@/modules/billing/server/activation-comodato-sync';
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
      select: {
        id: true,
        status: true,
        channel: true,
        period: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
      },
    });
    if (charge === null) throw new NotFoundError('Cobrança não encontrada.');
    if (charge.channel === 'INTEGRADOR_ASAAS') {
      throw new ValidationError(
        'Parcela do Asaas próprio do integrador: use o fluxo de regeneração ou baixa manual integrado.',
        { chargeId: ['Use o fluxo integrado do Asaas do integrador.'] },
      );
    }
    if (!canCancelCharge(charge.status)) {
      throw new ConflictError(
        charge.status === 'PAGA'
          ? 'Cobrança já quitada: cancelamento indisponível.'
          : 'Cobrança já cancelada.',
      );
    }
    if (charge.boletoSentAt != null || charge.integratorReportedPaidAt != null) {
      throw new ConflictError(
        'Boleto já enviado ou pagamento informado: cancelamento indisponível pelo integrador.',
      );
    }

    const updated = await tx.charge.update({
      where: { id: charge.id, organizationId: session.organizationId },
      data: { status: 'CANCELADA' },
    });
    await cancelComodatoDraftsForActivationChargeInTx(tx, charge.id);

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
