import { randomUUID } from 'node:crypto';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ConflictError, ForbiddenError, ValidationError } from '@/server/errors';
import { recordAudit } from '@/server/audit';
import { submitGestorDistributionInvoiceSchema } from '@/modules/distribution/types';

export type GestorDistributionInvoiceDto = {
  readonly id: string;
  readonly period: string;
  readonly invoiceNumber: string;
  readonly invoiceAmount: number;
  readonly validatedAt: string | null;
  readonly createdAt: string;
};

type RawInvoiceRow = {
  readonly id: string; readonly period: string; readonly invoiceNumber: string;
  readonly invoiceAmount: string | number; readonly validatedAt: Date | null; readonly createdAt: Date;
};

function assertGestorOnly(session: Session): void {
  if (session.role !== 'GESTOR' || session.scope !== 'GESTOR') {
    throw new ForbiddenError('Acesso exclusivo do Gestor.');
  }
}

export async function listGestorDistributionInvoices(session: Session): Promise<readonly GestorDistributionInvoiceDto[]> {
  assertAuthorized(session, 'distribution:read');
  assertGestorOnly(session);

  return executeTenantTransaction(session, 'distribution:read', async (tx) => {
    const rows = await tx.$queryRaw<RawInvoiceRow[]>`
      SELECT "id", "period", "invoice_number" AS "invoiceNumber",
             "invoice_amount"::double precision AS "invoiceAmount",
             "validated_at" AS "validatedAt", "created_at" AS "createdAt"
      FROM "distribution_invoices"
      WHERE "actor_org_id" = ${session.organizationId}::uuid
      ORDER BY "period" DESC, "created_at" DESC
      LIMIT 50
    `;
    return rows.map((row) => ({
      id: row.id, period: row.period, invoiceNumber: row.invoiceNumber,
      invoiceAmount: Number(row.invoiceAmount),
      validatedAt: row.validatedAt ? row.validatedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }));
  });
}

export async function submitGestorDistributionInvoice(session: Session, rawInput: unknown): Promise<{ readonly id: string }> {
  assertAuthorized(session, 'distribution:invoice:submit');
  assertGestorOnly(session);

  const parsed = submitGestorDistributionInvoiceSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError('Dados inválidos para Nota Fiscal.', parsed.error.flatten().fieldErrors);
  }
  const { period, invoiceNumber, invoiceAmount } = parsed.data;

  return executeTenantTransaction(session, 'distribution:invoice:submit', async (tx) => {
    const existing = await tx.$queryRaw<{ readonly id: string }[]>`
      SELECT "id" FROM "distribution_invoices"
      WHERE "period" = ${period} AND "actor_org_id" = ${session.organizationId}::uuid AND "invoice_number" = ${invoiceNumber}
      LIMIT 1
    `;
    if (existing.length > 0) {
      throw new ConflictError('Esta Nota Fiscal já foi enviada para este período.');
    }
    const invoiceId = randomUUID();
    const now = new Date();
    await tx.$executeRaw`
      INSERT INTO "distribution_invoices" (
        "id", "period", "actor_company_id", "actor_org_id",
        "invoice_number", "invoice_amount", "validated_at", "validated_by", "submitted_by", "updated_at"
      ) VALUES (
        ${invoiceId}::uuid, ${period}, NULL, ${session.organizationId}::uuid,
        ${invoiceNumber}, ${invoiceAmount}::decimal, NULL, NULL, ${session.userId}::uuid, ${now}
      )
    `;
    await recordAudit(tx, session.userId, session.organizationId, {
      action: 'SUBMIT_GESTOR_DISTRIBUTION_INVOICE', entityType: 'DistributionInvoice',
      entityId: invoiceId, after: { period, invoiceNumber, invoiceAmount },
    });
    return { id: invoiceId };
  });
}
