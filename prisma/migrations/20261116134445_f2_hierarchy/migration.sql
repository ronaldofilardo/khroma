-- CreateEnum
CREATE TYPE "payment_flow" AS ENUM ('DIRETO', 'VIA_INTEGRADOR');

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "in_custody" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_distributor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "manager_id" UUID,
ADD COLUMN     "payment_flow" "payment_flow",
ADD COLUMN     "uses_asaas" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "organizations_manager_id_idx" ON "organizations"("manager_id");

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- F2 RLS: Gestor enxerga e gerencia as organizações de Integradores sob sua carteira (R-24)
-- ---------------------------------------------------------------------------
CREATE POLICY "organizations_manager_portfolio" ON "organizations"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "users_manager_portfolio" ON "users"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND EXISTS (
      SELECT 1 FROM "organizations" o
      WHERE o."id" = "users"."organization_id"
        AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    )
  );

