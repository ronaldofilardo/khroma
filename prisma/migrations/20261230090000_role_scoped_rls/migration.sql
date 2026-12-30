-- Isolate ESTOQUISTA and COORDENADOR RLS scopes and enforce role-level boundaries.

-- COORDENADOR can read the regional lead portfolio, without inheriting GESTOR writes.
CREATE POLICY "organizations_coordinator_portfolio_read" ON "organizations"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'COORDENADOR'
    AND "manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

CREATE POLICY "leads_coordinator_read" ON "leads"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'COORDENADOR'
    AND (
      "assigned_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      OR EXISTS (
        SELECT 1 FROM "organizations" o
        WHERE o."id" = "leads"."assigned_org_id"
          AND o."manager_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
      )
      OR (
        "status" = 'UNROUTED'
        AND EXISTS (
          SELECT 1 FROM "ddd_routes" dr
          WHERE dr."ddd" = "leads"."ddd"
            AND dr."responsible_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
            AND dr."active" = true
        )
      )
    )
  );

CREATE POLICY "lead_events_coordinator_read" ON "lead_events"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'COORDENADOR'
    AND EXISTS (SELECT 1 FROM "leads" l WHERE l."id" = "lead_events"."lead_id")
  );

CREATE POLICY "ddd_routes_coordinator_read" ON "ddd_routes"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'COORDENADOR'
    AND "responsible_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
  );

-- ESTOQUISTA sees only the catalog and records required to receive and scan stock.
CREATE POLICY "products_estoquista_hardware_read" ON "products"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "is_hardware" = true
    AND "active" = true
    AND "deleted_at" IS NULL
  );

CREATE POLICY "responsible_companies_estoquista_batch_read" ON "responsible_companies"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."supplier_id" = "responsible_companies"."id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "equipment_batches_estoquista_read" ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (current_setting('app.current_scope', true) = 'ESTOQUISTA');

CREATE POLICY "equipment_batches_estoquista_update" ON "equipment_batches"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO')
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO', 'CONCLUIDO')
    AND ("updated_by" IS NULL OR "updated_by" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid)
  );

CREATE POLICY "equipment_inventories_estoquista_read" ON "equipment_inventories"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" = 'EM_ESTOQUE'
    AND "assigned_org_id" IS NULL
    AND "distributor_org_id" IS NULL
    AND "current_consumer_account_id" IS NULL
    AND "batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
  );

CREATE POLICY "equipment_inventories_estoquista_insert" ON "equipment_inventories"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" = 'EM_ESTOQUE'
    AND "assigned_org_id" IS NULL
    AND "distributor_org_id" IS NULL
    AND "current_consumer_account_id" IS NULL
    AND "created_by" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
    AND "batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
  );

CREATE POLICY "equipment_inventories_estoquista_delete" ON "equipment_inventories"
  AS PERMISSIVE FOR DELETE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" = 'EM_ESTOQUE'
    AND "assigned_org_id" IS NULL
    AND "distributor_org_id" IS NULL
    AND "current_consumer_account_id" IS NULL
    AND "batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
  );

CREATE POLICY "equipment_movements_estoquista_read" ON "equipment_movements"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_inventories" i
      WHERE i."id" = "equipment_movements"."inventory_id"
        AND i."assigned_org_id" IS NULL
        AND i."distributor_org_id" IS NULL
        AND i."current_consumer_account_id" IS NULL
        AND i."batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
    )
  );

CREATE POLICY "equipment_movements_estoquista_insert" ON "equipment_movements"
  AS PERMISSIVE FOR INSERT
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "from_status" IS NULL
    AND "to_status" = 'EM_ESTOQUE'
    AND "from_org_id" IS NULL
    AND "to_org_id" = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
    AND "actor_id" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
    AND EXISTS (
      SELECT 1 FROM "equipment_inventories" i
      WHERE i."id" = "equipment_movements"."inventory_id"
        AND i."assigned_org_id" IS NULL
        AND i."batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
    )
  );

CREATE POLICY "equipment_movements_estoquista_delete" ON "equipment_movements"
  AS PERMISSIVE FOR DELETE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "from_status" IS NULL
    AND "to_status" = 'EM_ESTOQUE'
    AND EXISTS (
      SELECT 1 FROM "equipment_inventories" i
      WHERE i."id" = "equipment_movements"."inventory_id"
        AND i."assigned_org_id" IS NULL
        AND i."batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
    )
  );

CREATE POLICY "purchase_orders_estoquista_read" ON "purchase_orders"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_id" = "purchase_orders"."id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "purchase_orders_estoquista_update" ON "purchase_orders"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ENVIADO', 'RECEBIMENTO_PARCIAL', 'RECEBIDO')
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_id" = "purchase_orders"."id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ENVIADO', 'RECEBIMENTO_PARCIAL', 'RECEBIDO')
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."purchase_order_id" = "purchase_orders"."id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "purchase_order_lines_estoquista_read" ON "purchase_order_lines"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_id" = "purchase_order_lines"."purchase_order_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "purchase_order_lines_estoquista_update" ON "purchase_order_lines"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_id" = "purchase_order_lines"."purchase_order_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."purchase_order_id" = "purchase_order_lines"."purchase_order_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "demand_allocations_estoquista_read" ON "demand_allocations"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('PREVISTA', 'RESERVADA')
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_line_id" = "demand_allocations"."purchase_order_line_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "demand_allocations_estoquista_update" ON "demand_allocations"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('PREVISTA', 'RESERVADA')
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_line_id" = "demand_allocations"."purchase_order_line_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('PREVISTA', 'RESERVADA')
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."purchase_order_line_id" = "demand_allocations"."purchase_order_line_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );

CREATE POLICY "equipment_requests_estoquista_allocated_read" ON "equipment_requests"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1
      FROM "demand_allocations" da
      WHERE da."equipment_request_id" = "equipment_requests"."id"
        AND da."status" IN ('PREVISTA', 'RESERVADA')
        AND da."purchase_order_line_id" = (
          SELECT b."purchase_order_line_id" FROM "equipment_batches" b
          WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        )
        AND EXISTS (
          SELECT 1 FROM "equipment_batches" b
          WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
            AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
        )
    )
  );

CREATE POLICY "equipment_request_fulfillments_estoquista_read" ON "equipment_request_fulfillments"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND EXISTS (
      SELECT 1 FROM "equipment_inventories" i
      WHERE i."id" = "equipment_request_fulfillments"."inventory_id"
        AND i."assigned_org_id" IS NULL
        AND i."batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
    )
  );

-- Restrictive guards make these scopes fail closed even if another permissive policy is added later.
DO $migration$
DECLARE
  target_table text;
  coordinator_read_tables text[] := ARRAY[
    'organizations', 'leads', 'lead_events', 'ddd_routes', 'users', 'sessions',
    'legal_documents', 'legal_document_versions', 'legal_acceptances',
    'notification_preferences', 'notification_recipients', 'notifications'
  ];
  estoquista_read_tables text[] := ARRAY[
    'organizations', 'sessions', 'products', 'responsible_companies',
    'equipment_batches', 'equipment_inventories', 'equipment_movements',
    'equipment_requests', 'equipment_request_fulfillments',
    'purchase_orders', 'purchase_order_lines', 'demand_allocations'
  ];
  coordinator_insert_tables text[] := ARRAY['audit_logs', 'legal_acceptances', 'notification_preferences'];
  coordinator_update_tables text[] := ARRAY['sessions', 'notification_preferences', 'notification_recipients'];
  coordinator_delete_tables text[] := ARRAY['notification_preferences'];
  estoquista_insert_tables text[] := ARRAY['equipment_inventories', 'equipment_movements'];
  estoquista_update_tables text[] := ARRAY[
    'equipment_batches', 'purchase_orders', 'purchase_order_lines', 'demand_allocations'
  ];
  estoquista_delete_tables text[] := ARRAY['equipment_inventories', 'equipment_movements'];
BEGIN
  FOR target_table IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity
  LOOP
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR SELECT USING (
        (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_select_guard', 'public', target_table,
      target_table, coordinator_read_tables,
      target_table, estoquista_read_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR INSERT WITH CHECK (
        (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_insert_guard', 'public', target_table,
      target_table, coordinator_insert_tables,
      target_table, estoquista_insert_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR UPDATE
        USING (
          (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
          AND (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
        )
        WITH CHECK (
          (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
          AND (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
        )',
      'role_scope_update_guard', 'public', target_table,
      target_table, coordinator_update_tables,
      target_table, estoquista_update_tables,
      target_table, coordinator_update_tables,
      target_table, estoquista_update_tables
    );
    EXECUTE format(
      'CREATE POLICY %I ON %I.%I AS RESTRICTIVE FOR DELETE USING (
        (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''COORDENADOR'' OR %L = ANY(%L::text[]))
        AND (COALESCE(current_setting(''app.current_scope'', true), '''') <> ''ESTOQUISTA'' OR %L = ANY(%L::text[]))
      )',
      'role_scope_delete_guard', 'public', target_table,
      target_table, coordinator_delete_tables,
      target_table, estoquista_delete_tables
    );
  END LOOP;
END
$migration$;
