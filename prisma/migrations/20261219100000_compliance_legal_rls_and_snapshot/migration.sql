-- Compliance jurídico: novos tipos de documento, snapshot comercial no aceite,
-- colunas cifradas expand-only em consumer_accounts e RLS nas 4 tabelas de compliance.
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).

-- 1. Novos tipos de documento em legal_document_type
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'TERMOS_ANEXO_GESTOR';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'TERMOS_ANEXO_COORDENADOR';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'TERMOS_ANEXO_INTEGRADOR';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'TERMOS_ANEXO_FUNCIONARIO';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'POLITICA_INTERNA_SUPORTE';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'CONTRATO_FORNECEDOR';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'CONTRATO_GESTOR_INTEGRADOR';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'CONTRATO_CONSUMIDOR_EMPRESARIAL';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'ANEXO_OPERADOR_DADOS';
ALTER TYPE "legal_document_type" ADD VALUE IF NOT EXISTS 'TERMO_DIREITO_USO';

-- 2. Snapshot comercial e hash em legal_acceptances
ALTER TABLE "legal_acceptances"
  ADD COLUMN IF NOT EXISTS "commercial_snapshot" JSONB,
  ADD COLUMN IF NOT EXISTS "snapshot_sha256" VARCHAR(64);

-- 3. Colunas cifradas (expand-only) em consumer_accounts para CPF/CNPJ e CPF do responsável
ALTER TABLE "consumer_accounts"
  ADD COLUMN IF NOT EXISTS "document_encrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "document_hash" TEXT,
  ADD COLUMN IF NOT EXISTS "responsible_cpf_encrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "responsible_cpf_hash" TEXT;

-- 4. RLS obrigatória nas 4 tabelas de compliance
ALTER TABLE "legal_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "legal_documents" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "legal_documents_suporte_all" ON "legal_documents";
CREATE POLICY "legal_documents_suporte_all" ON "legal_documents"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "legal_documents_authenticated_read" ON "legal_documents";
CREATE POLICY "legal_documents_authenticated_read" ON "legal_documents"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'ESTOQUISTA', 'CONSUMIDOR'
    )
  );

ALTER TABLE "legal_document_versions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "legal_document_versions" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "legal_document_versions_suporte_all" ON "legal_document_versions";
CREATE POLICY "legal_document_versions_suporte_all" ON "legal_document_versions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "legal_document_versions_authenticated_read" ON "legal_document_versions";
CREATE POLICY "legal_document_versions_authenticated_read" ON "legal_document_versions"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) IN (
      'SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO', 'ESTOQUISTA', 'CONSUMIDOR'
    )
  );

ALTER TABLE "legal_acceptances" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "legal_acceptances" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "legal_acceptances_suporte_all" ON "legal_acceptances";
CREATE POLICY "legal_acceptances_suporte_all" ON "legal_acceptances"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

DROP POLICY IF EXISTS "legal_acceptances_actor_read" ON "legal_acceptances";
CREATE POLICY "legal_acceptances_actor_read" ON "legal_acceptances"
  AS PERMISSIVE FOR SELECT
  USING (
    "user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
  );

DROP POLICY IF EXISTS "legal_acceptances_actor_insert" ON "legal_acceptances";
CREATE POLICY "legal_acceptances_actor_insert" ON "legal_acceptances"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    "user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
  );

ALTER TABLE "guardian_links" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "guardian_links" FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "guardian_links_suporte_all" ON "guardian_links";
CREATE POLICY "guardian_links_suporte_all" ON "guardian_links"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');
