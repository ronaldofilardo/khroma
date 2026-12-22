import { z } from 'zod';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { recordAudit } from '@/server/audit';
import { assertIntegratorScope } from '@/modules/billing/server/integrator-scope';
import { canReportComodatoPayment } from '@/modules/billing/domain/comodato-manual-workflow-rules';
import { notifyComodatoPaymentReported } from './billing-comodato-notifications';
import type { Session } from '@/server/session';

const reportComodatoInputSchema = z.object({
  installmentId: z.string().uuid('ID de parcela de comodato inválido.'),
});

/** Etapa 3 do comodato: o integrador informa que pagou a 1ª parcela. */
export async function reportComodatoPayment(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'billing:comodato:report-payment');
  assertIntegratorScope(session);

  const parsed = reportComodatoInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para informar pagamento.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'billing:comodato:report-payment', async (tx) => {
    const installment = await tx.comodatoInstallment.findFirst({
      where: { id: parsed.data.installmentId, organizationId: session.organizationId },
      select: {
        id: true,
        organizationId: true,
        installmentNumber: true,
        totalInstallments: true,
        status: true,
        boletoSentAt: true,
        integratorReportedPaidAt: true,
        comodatoCharge: {
          select: {
            activationChargeId: true,
            product: { select: { code: true, name: true } },
          },
        },
      },
    });
    if (installment === null) throw new NotFoundError('Parcela de comodato não encontrada.');
    if (installment.installmentNumber === 1 && installment.comodatoCharge?.activationChargeId) {
      throw new ConflictError('Informe o pagamento da 1ª parcela pelo boleto unificado de ativação.');
    }

    if (!canReportComodatoPayment(installment)) {
      throw new ConflictError(resolveComodatoReportBlockReason(installment));
    }

    const now = new Date();
    const updated = await tx.comodatoInstallment.update({
      where: { id: installment.id },
      data: { integratorReportedPaidAt: now },
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'REPORT_COMODATO_PAYMENT',
      entityType: 'ComodatoInstallment',
      entityId: installment.id,
      before: { status: installment.status, integratorReportedPaidAt: null },
      after: { status: updated.status, integratorReportedPaidAt: now },
    });
    const org = typeof tx.organization?.findUnique === 'function'
      ? await tx.organization.findUnique({ where: { id: session.organizationId }, select: { name: true } })
      : null;
    const product = installment.comodatoCharge?.product;
    await notifyComodatoPaymentReported(tx, {
      installmentId: installment.id,
      organizationId: session.organizationId,
      actorId: session.userId,
      integratorName: org?.name,
      productLabel: product ? `${product.code} — ${product.name}` : undefined,
      installmentLabel: installment.totalInstallments ? `${installment.installmentNumber}/${installment.totalInstallments}` : undefined,
    });

    return { installmentId: updated.id, integratorReportedPaidAt: now };
  });
}

function resolveComodatoReportBlockReason(installment: {
  readonly status: string;
  readonly boletoSentAt: Date | null;
  readonly integratorReportedPaidAt: Date | null;
}): string {
  if (installment.status === 'PAGA') return 'Esta parcela de comodato já foi quitada.';
  if (installment.boletoSentAt === null) {
    return 'Aguardando o envio do boleto do equipamento pelo Gestor ou SUPORTE.';
  }
  if (installment.integratorReportedPaidAt !== null) {
    return 'Pagamento já informado. Aguardando confirmação do SUPORTE.';
  }
  return 'Parcela fora da etapa para informar pagamento.';
}
