import { ValidationError } from '@/server/errors';
import type { TenantTransaction } from '@/server/tenant-transaction';

interface InvoiceUpsertParams {
  readonly invoiceId: string;
  readonly period: string;
  readonly actorCompanyId: string | null;
  readonly actorOrgId: string | null;
  readonly invoiceNumber: string;
  readonly invoiceAmount: number;
  readonly validatedBy: string;
  readonly now: Date;
}

/**
 * Persiste NF de fornecedor ou gestor usando o índice único correspondente.
 * Evita colisão NULL != NULL e garante isolamento por `actor_org_id` para Gestor.
 */
export async function upsertValidatedDistributionInvoice(
  tx: TenantTransaction,
  params: InvoiceUpsertParams,
): Promise<void> {
  if (params.actorCompanyId !== null) {
    await tx.$executeRaw`
      INSERT INTO "distribution_invoices" (
        "id", "period", "actor_company_id", "actor_org_id",
        "invoice_number", "invoice_amount", "validated_at", "validated_by", "updated_at"
      )
      VALUES (
        ${params.invoiceId}::uuid, ${params.period}, ${params.actorCompanyId}::uuid, ${params.actorOrgId}::uuid,
        ${params.invoiceNumber}, ${params.invoiceAmount}::decimal, ${params.now}, ${params.validatedBy}::uuid, ${params.now}
      )
      ON CONFLICT ("period", "actor_company_id", "invoice_number")
      DO UPDATE SET
        "invoice_amount" = EXCLUDED."invoice_amount",
        "validated_at" = EXCLUDED."validated_at",
        "validated_by" = EXCLUDED."validated_by",
        "updated_at" = EXCLUDED."updated_at"
    `;
    return;
  }
  if (params.actorOrgId === null) {
    throw new ValidationError('Informe a organização do gestor para validar a Nota Fiscal.');
  }
  await tx.$executeRaw`
    INSERT INTO "distribution_invoices" (
      "id", "period", "actor_company_id", "actor_org_id",
      "invoice_number", "invoice_amount", "validated_at", "validated_by", "updated_at"
    )
    VALUES (
      ${params.invoiceId}::uuid, ${params.period}, NULL, ${params.actorOrgId}::uuid,
      ${params.invoiceNumber}, ${params.invoiceAmount}::decimal, ${params.now}, ${params.validatedBy}::uuid, ${params.now}
    )
    ON CONFLICT ("period", "actor_org_id", "invoice_number") WHERE "actor_org_id" IS NOT NULL
    DO UPDATE SET
      "invoice_amount" = EXCLUDED."invoice_amount",
      "validated_at" = EXCLUDED."validated_at",
      "validated_by" = EXCLUDED."validated_by",
      "updated_at" = EXCLUDED."updated_at"
  `;
}

/**
 * Vincula linhas ao ID da NF filtrando estritamente por fornecedor ou gestor.
 */
export async function linkDistributionLinesToInvoice(
  tx: TenantTransaction,
  params: {
    readonly period: string;
    readonly invoiceNumber: string;
    readonly actorCompanyId: string | null;
    readonly actorOrgId: string | null;
    readonly lineIds: readonly string[];
  },
): Promise<void> {
  if (params.actorCompanyId !== null) {
    await tx.$executeRaw`
      UPDATE "distribution_lines"
      SET "invoice_id" = (
        SELECT "id" FROM "distribution_invoices"
        WHERE "period" = ${params.period}
          AND "invoice_number" = ${params.invoiceNumber}
          AND "actor_company_id" = ${params.actorCompanyId}::uuid
        ORDER BY "updated_at" DESC
        LIMIT 1
      )
      WHERE "id" = ANY(${[...params.lineIds]}::uuid[])
    `;
    return;
  }
  await tx.$executeRaw`
    UPDATE "distribution_lines"
    SET "invoice_id" = (
      SELECT "id" FROM "distribution_invoices"
      WHERE "period" = ${params.period}
        AND "invoice_number" = ${params.invoiceNumber}
        AND "actor_company_id" IS NULL
        AND "actor_org_id" = ${params.actorOrgId}::uuid
      ORDER BY "updated_at" DESC
      LIMIT 1
    )
    WHERE "id" = ANY(${[...params.lineIds]}::uuid[])
  `;
}
