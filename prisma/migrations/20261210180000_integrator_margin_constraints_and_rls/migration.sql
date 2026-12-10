-- F36.1: Índices únicos parciais + RLS exclusivo do Integrador + policy DELETE em service items

-- Substitui o índice único amplo (que impedia múltiplos ARQUIVADO e recriação após soft-delete)
DROP INDEX IF EXISTS "integrator_margin_configs_organization_id_consumer_account__key";

CREATE UNIQUE INDEX "integrator_margin_configs_one_active_per_product_idx"
  ON "integrator_margin_configs"("organization_id", "consumer_account_id", "product_id")
  WHERE "status" = 'ATIVO' AND "deleted_at" IS NULL;

CREATE UNIQUE INDEX "integrator_margin_configs_one_draft_per_product_idx"
  ON "integrator_margin_configs"("organization_id", "consumer_account_id", "product_id")
  WHERE "status" = 'RASCUNHO' AND "deleted_at" IS NULL;

-- SUPORTE não tem acesso aos dados de margem do Integrador
DROP POLICY IF EXISTS "integrator_margin_configs_support_select" ON "integrator_margin_configs";
DROP POLICY IF EXISTS "integrator_margin_service_items_support_select" ON "integrator_margin_service_items";

-- Permite ao Integrador dono substituir itens de serviço ao editar um rascunho
CREATE POLICY "integrator_margin_service_items_integrator_delete" ON "integrator_margin_service_items"
  AS PERMISSIVE FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM "integrator_margin_configs" imc
      WHERE imc."id" = "integrator_margin_service_items"."margin_config_id"
        AND imc."organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        AND current_setting('app.current_scope', true) = 'INTEGRADOR'
    )
  );
