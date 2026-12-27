import { randomUUID } from 'node:crypto';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { NotFoundError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { validateSupplierInvoiceSchema } from '@/modules/distribution/types';
import { roundAmount, toNumber } from '@/modules/billing/domain/decimal-rules';
import { assertSupportScope } from './distribution-scope-guard';

/**
 * Registra e valida a NF recebida do fornecedor/gestor para um grupo de linhas no período.
 * Usa `distribution_invoices` como fonte única de verdade para `invoiceAmount` (sem duplicar).
 * Divergências (valor da NF ≠ total apurado) são aceitas e gravadas na auditoria.
 */
export async function validateSupplierInvoice(session: Session, rawInput: unknown) {
  assertAuthorized(session, 'distribution:manage');
  assertSupportScope(session);

  const parsed = validateSupplierInvoiceSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Nota Fiscal.', parsed.error.flatten().fieldErrors);
  }

  return executeTenantTransaction(session, 'distribution:manage', async (tx) => {
    const lines = await tx.distributionLine.findMany({
      where: {
        id: { in: parsed.data.lineIds },
        actor: { not: 'SUPORTE' },
        run: { period: parsed.data.period },
      },
      select: { id: true, amount: true, invoiceStatus: true, invoiceNumber: true },
    });
    if (lines.length === 0) throw new NotFoundError('Nenhuma linha elegível encontrada para o período.');

    const expectedTotal = roundAmount(lines.reduce((sum, line) => sum + toNumber(line.amount), 0));
    const divergence = roundAmount(parsed.data.invoiceAmount - expectedTotal);
    const now = new Date();
    const invoiceId = randomUUID();

    await tx.$executeRaw`
      INSERT INTO "distribution_invoices" (
        "id", "period", "actor_company_id", "actor_org_id",
        "invoice_number", "invoice_amount", "validated_at", "validated_by", "updated_at"
      )
      VALUES (
        ${invoiceId}::uuid,
        ${parsed.data.period},
        ${parsed.data.actorCompanyId}::uuid,
        ${parsed.data.actorOrgId}::uuid,
        ${parsed.data.invoiceNumber},
        ${parsed.data.invoiceAmount}::decimal,
        ${now},
        ${session.userId}::uuid,
        ${now}
      )
      ON CONFLICT ("period", "actor_company_id", "invoice_number")
      DO UPDATE SET
        "invoice_amount" = EXCLUDED."invoice_amount",
        "validated_at" = EXCLUDED."validated_at",
        "validated_by" = EXCLUDED."validated_by",
        "updated_at" = EXCLUDED."updated_at"
    `;

    await tx.distributionLine.updateMany({
      where: { id: { in: lines.map((line) => line.id) } },
      data: {
        invoiceNumber: parsed.data.invoiceNumber,
        invoiceStatus: 'NF_VALIDADA',
        invoiceValidatedAt: now,
        updatedBy: session.userId,
      },
    });

    await tx.$executeRaw`
      UPDATE "distribution_lines"
      SET "invoice_id" = (
        SELECT "id" FROM "distribution_invoices"
        WHERE "period" = ${parsed.data.period}
          AND "invoice_number" = ${parsed.data.invoiceNumber}
          AND ("actor_company_id" IS NOT DISTINCT FROM ${parsed.data.actorCompanyId}::uuid)
        ORDER BY "updated_at" DESC
        LIMIT 1
      )
      WHERE "id" = ANY(${lines.map((line) => line.id)}::uuid[])
    `;

    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'VALIDATE_SUPPLIER_INVOICE',
      entityType: 'DistributionInvoice',
      entityId: invoiceId,
      before: { lineCount: lines.length, expectedTotal },
      after: {
        period: parsed.data.period,
        invoiceNumber: parsed.data.invoiceNumber,
        invoiceAmount: parsed.data.invoiceAmount,
        expectedTotal,
        divergence,
        lineIds: lines.map((line) => line.id),
      },
    });

    return { expectedTotal, invoiceAmount: parsed.data.invoiceAmount, divergence, updatedCount: lines.length };
  });
}
