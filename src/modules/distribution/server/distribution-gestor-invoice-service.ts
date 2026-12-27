import { randomUUID } from 'node:crypto';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError, NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { emitNotificationInTx } from '@/modules/notifications/server/notification-emitter';
import { validateSupplierInvoiceSchema } from '@/modules/distribution/types';

/**
 * Fluxo self-service do GESTOR: informa NF nº [X] no valor R$ [Y] (`NF_INFORMADA`)
 * e notifica o SUPORTE para revisar e concordar (`NF_VALIDADA`).
 */
export async function submitGestorInvoice(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:read');
  if (session.scope !== 'GESTOR') {
    throw new ForbiddenError('Apenas o Gestor pode informar a própria Nota Fiscal.');
  }

  const parsed = validateSupplierInvoiceSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos da Nota Fiscal.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const lines = await tx.distributionLine.findMany({
      where: {
        id: { in: parsed.data.lineIds },
        actor: 'GESTOR',
        actorOrgId: session.organizationId,
        run: { period: parsed.data.period },
      },
      select: { id: true },
    });
    if (lines.length === 0) throw new NotFoundError('Nenhuma linha de repasse encontrada para este Gestor.');

    const now = new Date();
    const invoiceId = randomUUID();
    await tx.$executeRaw`
      INSERT INTO "distribution_invoices" (
        "id", "period", "actor_company_id", "actor_org_id",
        "invoice_number", "invoice_amount", "submitted_by", "updated_at"
      )
      VALUES (
        ${invoiceId}::uuid,
        ${parsed.data.period},
        NULL,
        ${session.organizationId}::uuid,
        ${parsed.data.invoiceNumber},
        ${parsed.data.invoiceAmount}::decimal,
        ${session.userId}::uuid,
        ${now}
      )
    `;

    await tx.distributionLine.updateMany({
      where: { id: { in: lines.map((line) => line.id) } },
      data: {
        invoiceNumber: parsed.data.invoiceNumber,
        invoiceStatus: 'NF_INFORMADA',
        updatedBy: session.userId,
      },
    });

    await tx.$executeRaw`
      UPDATE "distribution_lines"
      SET "invoice_id" = ${invoiceId}::uuid
      WHERE "id" = ANY(${lines.map((line) => line.id)}::uuid[])
    `;

    await emitNotificationInTx(tx, {
      targetOrganizationId: null,
      type: 'CLOSING_DISPUTE_OPENED',
      title: `Gestor informou NF ${parsed.data.invoiceNumber} (${parsed.data.period})`,
      body: `Valor informado: R$ ${parsed.data.invoiceAmount.toFixed(2).replace('.', ',')}. Confira e valide em Apuração.`,
      href: '/painel/apuracao',
      entityType: 'DistributionInvoice',
      entityId: invoiceId,
      dedupeKey: `gestor-nf:${parsed.data.period}:${session.organizationId}:${parsed.data.invoiceNumber}`,
      actorId: session.userId,
      candidateRoles: ['SUPORTE'],
    });

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'SUBMIT_GESTOR_INVOICE',
      entityType: 'DistributionInvoice',
      entityId: invoiceId,
      before: { invoiceStatus: 'AGUARDANDO_NF' },
      after: {
        period: parsed.data.period,
        invoiceNumber: parsed.data.invoiceNumber,
        invoiceAmount: parsed.data.invoiceAmount,
        invoiceStatus: 'NF_INFORMADA',
      },
    });

    return { invoiceId, updatedCount: lines.length };
  });
}
