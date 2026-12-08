-- Fatia 2: Tabelas N:N de atendimento de pedidos e ledger imutável de custódia.

CREATE TABLE "equipment_request_fulfillments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "request_id" UUID NOT NULL,
  "inventory_id" UUID NOT NULL,
  "dispatched_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dispatched_by" UUID,
  CONSTRAINT "equipment_request_fulfillments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "equipment_request_fulfillments_request_id_fkey"
    FOREIGN KEY ("request_id") REFERENCES "equipment_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "equipment_request_fulfillments_inventory_id_fkey"
    FOREIGN KEY ("inventory_id") REFERENCES "equipment_inventories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "equipment_request_fulfillments_request_id_inventory_id_key"
  ON "equipment_request_fulfillments"("request_id", "inventory_id");
CREATE INDEX "equipment_request_fulfillments_request_id_idx"
  ON "equipment_request_fulfillments"("request_id");
CREATE INDEX "equipment_request_fulfillments_inventory_id_idx"
  ON "equipment_request_fulfillments"("inventory_id");

CREATE TABLE "equipment_movements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "inventory_id" UUID NOT NULL,
  "from_status" "equipment_status",
  "to_status" "equipment_status" NOT NULL,
  "from_org_id" UUID,
  "to_org_id" UUID,
  "request_id" UUID,
  "actor_id" UUID,
  "reason" VARCHAR(240),
  "occurred_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "equipment_movements_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "equipment_movements_inventory_id_fkey"
    FOREIGN KEY ("inventory_id") REFERENCES "equipment_inventories"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "equipment_movements_inventory_id_occurred_at_idx"
  ON "equipment_movements"("inventory_id", "occurred_at");
CREATE INDEX "equipment_movements_request_id_idx"
  ON "equipment_movements"("request_id");

ALTER TABLE "equipment_request_fulfillments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_request_fulfillments" FORCE ROW LEVEL SECURITY;

CREATE POLICY equipment_request_fulfillments_support_all
  ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY equipment_request_fulfillments_system_all
  ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY equipment_request_fulfillments_tenant_select
  ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM "equipment_requests" r
      WHERE r.id = "equipment_request_fulfillments".request_id
        AND (
          r.requester_org_id::text = current_setting('app.current_organization_id', true)
          OR r.target_org_id::text = current_setting('app.current_organization_id', true)
        )
    )
  );

CREATE POLICY equipment_request_fulfillments_tenant_insert
  ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM "equipment_requests" r
      WHERE r.id = "equipment_request_fulfillments".request_id
        AND (
          r.requester_org_id::text = current_setting('app.current_organization_id', true)
          OR r.target_org_id::text = current_setting('app.current_organization_id', true)
        )
    )
  );

ALTER TABLE "equipment_movements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "equipment_movements" FORCE ROW LEVEL SECURITY;

CREATE POLICY equipment_movements_support_all
  ON "equipment_movements"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SUPORTE')
  WITH CHECK (current_setting('app.current_scope', true) = 'SUPORTE');

CREATE POLICY equipment_movements_system_all
  ON "equipment_movements"
  AS PERMISSIVE FOR ALL
  USING (current_setting('app.current_scope', true) = 'SYSTEM')
  WITH CHECK (current_setting('app.current_scope', true) = 'SYSTEM');

CREATE POLICY equipment_movements_tenant_select
  ON "equipment_movements"
  AS PERMISSIVE FOR SELECT
  USING (
    from_org_id::text = current_setting('app.current_organization_id', true)
    OR to_org_id::text = current_setting('app.current_organization_id', true)
  );

CREATE POLICY equipment_movements_tenant_insert
  ON "equipment_movements"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    from_org_id::text = current_setting('app.current_organization_id', true)
    OR to_org_id::text = current_setting('app.current_organization_id', true)
  );
