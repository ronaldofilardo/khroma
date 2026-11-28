-- CreateEnum
CREATE TYPE "distribution_run_status" AS ENUM ('PREVISTO', 'PAGO', 'CONCILIADO');

-- CreateEnum
CREATE TYPE "distribution_line_status" AS ENUM ('PREVISTO', 'PAGO', 'CONCILIADO');

-- CreateTable
CREATE TABLE "distribution_runs" (
    "id" UUID NOT NULL,
    "period" CHAR(7) NOT NULL,
    "product_id" UUID NOT NULL,
    "product_name" VARCHAR(160) NOT NULL,
    "product_code" VARCHAR(40) NOT NULL,
    "base_amount" DECIMAL(12,2) NOT NULL,
    "license_count" INTEGER NOT NULL DEFAULT 0,
    "report_count" INTEGER NOT NULL DEFAULT 0,
    "fee_excluded_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "distribution_run_status" NOT NULL DEFAULT 'PREVISTO',
    "generated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(3),
    "reconciled_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "distribution_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "distribution_lines" (
    "id" UUID NOT NULL,
    "run_id" UUID NOT NULL,
    "actor" "participation_actor" NOT NULL,
    "role" VARCHAR(80) NOT NULL,
    "actor_org_id" UUID,
    "actor_company_id" UUID,
    "share_percent" DECIMAL(5,2) NOT NULL,
    "base_amount" DECIMAL(12,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "distribution_line_status" NOT NULL DEFAULT 'PREVISTO',
    "description" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "distribution_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "distribution_runs_period_product_id_key" ON "distribution_runs"("period", "product_id");

-- CreateIndex
CREATE INDEX "distribution_runs_status_idx" ON "distribution_runs"("status");

-- CreateIndex
CREATE INDEX "distribution_runs_generated_at_idx" ON "distribution_runs"("generated_at");

-- CreateIndex
CREATE INDEX "distribution_lines_run_id_idx" ON "distribution_lines"("run_id");

-- CreateIndex
CREATE INDEX "distribution_lines_actor_org_id_status_idx" ON "distribution_lines"("actor_org_id", "status");

-- AddForeignKey
ALTER TABLE "distribution_lines" ADD CONSTRAINT "distribution_lines_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "distribution_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- F5 RLS (R-24): apuração e distribuição de receitas. Caminhos:
--   1. SUPORTE — gera lotes, marca PAGO, concilia e audita (página de
--      apuração); escrita e leitura globais, porque o lote atravessa
--      integradores e carteiras de vários gestores.
--   2. GESTOR — leitura do próprio extrato: linhas cujo `actor_org_id` é a
--      sua organização (e os lotes que as contêm). Sem escrita.
--   3. SYSTEM — rotinas futuras do mesmo jeito que as demais tabelas.
-- O integrador não tem política nenhuma: não é ator de distribuição (§6.7).
-- ---------------------------------------------------------------------------
ALTER TABLE "distribution_runs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "distribution_runs" FORCE ROW LEVEL SECURITY;
ALTER TABLE "distribution_lines" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "distribution_lines" FORCE ROW LEVEL SECURITY;

CREATE POLICY "distribution_runs_support_all" ON "distribution_runs"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "distribution_runs_system_all" ON "distribution_runs"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

-- Gestor lê o lote que contém alguma linha sua (extrato regional).
CREATE POLICY "distribution_runs_actor_read" ON "distribution_runs"
  AS PERMISSIVE FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM "distribution_lines" "dl"
    WHERE "dl"."run_id" = "distribution_runs"."id"
      AND "dl"."actor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  ));

CREATE POLICY "distribution_lines_support_all" ON "distribution_lines"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "distribution_lines_system_all" ON "distribution_lines"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "distribution_lines_actor_read" ON "distribution_lines"
  AS PERMISSIVE FOR SELECT
  USING ("actor_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid);
