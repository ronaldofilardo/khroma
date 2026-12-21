-- Adiciona colunas asaas_customer_id declaradas no schema.prisma (commit 5a0d89c) sem migration prévia.
ALTER TABLE "organizations"
  ADD COLUMN IF NOT EXISTS "asaas_customer_id" VARCHAR(80);

CREATE UNIQUE INDEX IF NOT EXISTS "organizations_asaas_customer_id_key"
  ON "organizations"("asaas_customer_id");

ALTER TABLE "consumer_accounts"
  ADD COLUMN IF NOT EXISTS "asaas_customer_id" VARCHAR(80);

CREATE UNIQUE INDEX IF NOT EXISTS "consumer_accounts_asaas_customer_id_key"
  ON "consumer_accounts"("asaas_customer_id");
