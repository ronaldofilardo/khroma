-- Phase 4b Partial Unique Indexes (WHERE "deleted_at" IS NULL):
-- Allows soft-deleted records to release mutable business keys for re-creation
-- without breaking Prisma Client @unique declarations.

DROP INDEX IF EXISTS "organizations_document_hash_key";
CREATE UNIQUE INDEX "organizations_document_hash_key"
  ON "organizations"("document_hash")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "organizations_kind_name_key";
CREATE UNIQUE INDEX "organizations_kind_name_key"
  ON "organizations"("kind", "name")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "organizations_asaas_customer_id_key";
CREATE UNIQUE INDEX "organizations_asaas_customer_id_key"
  ON "organizations"("asaas_customer_id")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "users_email_key";
CREATE UNIQUE INDEX "users_email_key"
  ON "users"("email")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "products_code_key";
CREATE UNIQUE INDEX "products_code_key"
  ON "products"("code")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "responsible_companies_document_hash_key";
CREATE UNIQUE INDEX "responsible_companies_document_hash_key"
  ON "responsible_companies"("document_hash")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "integrator_asaas_accounts_organization_id_key";
CREATE UNIQUE INDEX "integrator_asaas_accounts_organization_id_key"
  ON "integrator_asaas_accounts"("organization_id")
  WHERE "deleted_at" IS NULL;

DROP INDEX IF EXISTS "integrator_asaas_accounts_webhook_slug_key";
CREATE UNIQUE INDEX "integrator_asaas_accounts_webhook_slug_key"
  ON "integrator_asaas_accounts"("webhook_slug")
  WHERE "deleted_at" IS NULL;
