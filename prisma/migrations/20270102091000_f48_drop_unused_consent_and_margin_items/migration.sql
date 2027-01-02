-- F48: Remove tabelas e coluna sem uso em produção (substituídas por legal_acceptances
-- e pelos totais consolidados em integrator_margin_configs).
-- Pré-requisito em produção: confirmar ausência de registros legados antes de aplicar:
--   SELECT count(*) FROM "consent_records";
--   SELECT count(*) FROM "integrator_margin_service_items";

DROP TABLE IF EXISTS "integrator_margin_service_items";
ALTER TABLE "integrator_margin_configs" DROP COLUMN IF EXISTS "second_installment_details";
DROP TABLE IF EXISTS "consent_records";
