-- Wave 2: Janela de 30 dias entre retirada e devolução/reinstalação ou multa de 20%.

CREATE TYPE "comodato_withdrawal_status" AS ENUM (
  'AGUARDANDO_DESTINO',
  'DEVOLVIDO',
  'REINSTALADO',
  'MULTA_APLICADA'
);

CREATE TABLE "comodato_withdrawals" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "manager_id" UUID,
  "inventory_id" UUID NOT NULL,
  "comodato_charge_id" UUID NOT NULL,
  "consumer_account_id" UUID,
  "status" "comodato_withdrawal_status" NOT NULL DEFAULT 'AGUARDANDO_DESTINO',
  "remaining_installments" INTEGER NOT NULL,
  "installment_amount" DECIMAL(12,2) NOT NULL,
  "withdrawn_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "return_deadline_at" TIMESTAMPTZ(3) NOT NULL,
  "resolved_at" TIMESTAMPTZ(3),
  "reinstalled_comodato_charge_id" UUID,
  "penalty_amount" DECIMAL(12,2),
  "penalty_applied_at" TIMESTAMPTZ(3),
  "penalty_reason" VARCHAR(300),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_by" UUID,
  "updated_by" UUID,

  CONSTRAINT "comodato_withdrawals_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "comodato_withdrawals_inventory_id_fkey"
    FOREIGN KEY ("inventory_id") REFERENCES "equipment_inventories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "comodato_withdrawals_comodato_charge_id_fkey"
    FOREIGN KEY ("comodato_charge_id") REFERENCES "comodato_charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "comodato_withdrawals_organization_id_status_idx"
  ON "comodato_withdrawals"("organization_id", "status");
CREATE INDEX "comodato_withdrawals_inventory_id_status_idx"
  ON "comodato_withdrawals"("inventory_id", "status");
CREATE INDEX "comodato_withdrawals_return_deadline_at_idx"
  ON "comodato_withdrawals"("return_deadline_at");

ALTER TABLE "comodato_withdrawals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "comodato_withdrawals" FORCE ROW LEVEL SECURITY;

CREATE POLICY "comodato_withdrawals_support_all" ON "comodato_withdrawals"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY "comodato_withdrawals_system_all" ON "comodato_withdrawals"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY "comodato_withdrawals_gestor_read" ON "comodato_withdrawals"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'GESTOR'
    AND "manager_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
  );

CREATE POLICY "comodato_withdrawals_integrator_all" ON "comodato_withdrawals"
  AS PERMISSIVE FOR ALL
  USING (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'INTEGRADOR'
    AND "organization_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );
