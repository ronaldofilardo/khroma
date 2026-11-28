-- F1 — Fundação: schema de identidade e conformidade + RLS (R-24).
-- Contexto de sessão definido por executeTenantTransaction / executeAuthTransaction:
--   app.current_organization_id, app.current_actor_id, app.current_scope
-- Escopos: SUPORTE | GESTOR | INTEGRADOR | CONSUMIDOR | AUTH
-- ste-exception R-24: múltiplos caminhos de acesso por design (docs/ste-dev.md §3.2).
--
-- NULLIF(x, '')::uuid converte contexto vazio em NULL. Comparação com NULL é falsa,
-- então ausência de contexto nega tudo em vez de abortar a query com erro de cast.

-- CreateEnum
CREATE TYPE "organization_kind" AS ENUM ('OPERADORA', 'PARCEIRA', 'CONSUMIDORA');

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('SUPORTE', 'GESTOR', 'COORDENADOR', 'INTEGRADOR', 'FUNCIONARIO');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'SUSPENDED', 'DEPARTED', 'IN_CUSTODY');

-- CreateTable
CREATE TABLE "organizations" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "kind" "organization_kind" NOT NULL,
    "document_encrypted" TEXT,
    "document_hash" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "full_name" VARCHAR(160) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "user_role" NOT NULL,
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "mfa_secret_encrypted" TEXT,
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMPTZ(3),
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(512),
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "email" VARCHAR(254) NOT NULL,
    "succeeded" BOOLEAN NOT NULL,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_records" (
    "id" UUID NOT NULL,
    "subject_email" VARCHAR(254) NOT NULL,
    "purpose" VARCHAR(80) NOT NULL,
    "document_version" VARCHAR(20) NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "entity_type" VARCHAR(80) NOT NULL,
    "entity_id" UUID,
    "organization_id" UUID,
    "before" JSONB,
    "after" JSONB,
    "correlation_id" VARCHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizations_document_hash_key" ON "organizations"("document_hash");
CREATE INDEX "organizations_kind_idx" ON "organizations"("kind");
CREATE INDEX "organizations_deleted_at_idx" ON "organizations"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE INDEX "users_organization_id_idx" ON "users"("organization_id");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_deleted_at_idx" ON "users"("deleted_at");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE INDEX "login_attempts_email_created_at_idx" ON "login_attempts"("email", "created_at");
CREATE INDEX "login_attempts_ip_address_created_at_idx" ON "login_attempts"("ip_address", "created_at");

-- CreateIndex
CREATE INDEX "consent_records_subject_email_purpose_idx" ON "consent_records"("subject_email", "purpose");
CREATE INDEX "consent_records_created_at_idx" ON "consent_records"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");
CREATE INDEX "audit_logs_organization_id_created_at_idx" ON "audit_logs"("organization_id", "created_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "login_attempts" ADD CONSTRAINT "login_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Row-Level Security (R-24)
-- ---------------------------------------------------------------------------
ALTER TABLE "organizations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "organizations" FORCE ROW LEVEL SECURITY;
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" FORCE ROW LEVEL SECURITY;
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions" FORCE ROW LEVEL SECURITY;
ALTER TABLE "login_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "login_attempts" FORCE ROW LEVEL SECURITY;
ALTER TABLE "consent_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "consent_records" FORCE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" FORCE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- organizations: isolamento por tenant + visão global do SUPORTE.
-- ---------------------------------------------------------------------------
CREATE POLICY "organizations_tenant_isolation" ON "organizations"
  AS PERMISSIVE FOR ALL
  USING ("id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "organizations_support_global" ON "organizations"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

-- ---------------------------------------------------------------------------
-- users: mesmo tenant, o próprio ator (leitura), SUPORTE (global) e AUTH (login).
-- users_self_access é SELECT only: papel e organização não são mutáveis pelo titular.
-- ---------------------------------------------------------------------------
CREATE POLICY "users_tenant_isolation" ON "users"
  AS PERMISSIVE FOR ALL
  USING ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid)
  WITH CHECK ("organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);

CREATE POLICY "users_self_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING ("id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid);

CREATE POLICY "users_support_global" ON "users"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

-- Escopo AUTH: somente leitura de credencial durante o login. A aplicação consulta
-- exclusivamente por email e jamais serve dado de negócio neste escopo.
CREATE POLICY "users_auth_read" ON "users"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'AUTH');

-- ---------------------------------------------------------------------------
-- sessions: dono da sessão, escopo AUTH (validação por token) ou SUPORTE.
-- ---------------------------------------------------------------------------
CREATE POLICY "sessions_owner_access" ON "sessions"
  AS PERMISSIVE FOR ALL
  USING ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid)
  WITH CHECK ("user_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid);

CREATE POLICY "sessions_auth_access" ON "sessions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'AUTH')
  WITH CHECK (current_setting('app.current_scope', true) = 'AUTH');

CREATE POLICY "sessions_support_global" ON "sessions"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

-- ---------------------------------------------------------------------------
-- login_attempts: gravado e lido no escopo AUTH; leitura também pelo SUPORTE.
-- ---------------------------------------------------------------------------
CREATE POLICY "login_attempts_auth_access" ON "login_attempts"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'AUTH')
  WITH CHECK (current_setting('app.current_scope', true) = 'AUTH');

CREATE POLICY "login_attempts_support_read" ON "login_attempts"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- ---------------------------------------------------------------------------
-- consent_records: append-only. Gravação pública; leitura pelo SUPORTE.
-- ---------------------------------------------------------------------------
CREATE POLICY "consent_records_append" ON "consent_records"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (true);

CREATE POLICY "consent_records_support_read" ON "consent_records"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

-- ---------------------------------------------------------------------------
-- audit_logs: append-only. Gravação pela aplicação; leitura pelo SUPORTE.
-- Sem policy de UPDATE/DELETE: alteração afeta zero linhas em qualquer escopo.
-- ---------------------------------------------------------------------------
CREATE POLICY "audit_logs_append" ON "audit_logs"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (true);

CREATE POLICY "audit_logs_support_read" ON "audit_logs"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'SUPORTE');

REVOKE UPDATE, DELETE ON "audit_logs" FROM PUBLIC;
REVOKE UPDATE, DELETE ON "consent_records" FROM PUBLIC;
