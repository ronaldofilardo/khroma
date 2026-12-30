-- Keep session revocation available to ESTOQUISTA while retaining restrictive write allowlists.
DO $migration$
DECLARE
  target_table text;
  coordinator_update_tables text[] := ARRAY['sessions', 'notification_preferences', 'notification_recipients'];
  estoquista_update_tables text[] := ARRAY[
    'sessions', 'equipment_batches', 'purchase_orders', 'purchase_order_lines', 'demand_allocations'
  ];
BEGIN
  FOR target_table IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relrowsecurity
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 'role_scope_update_guard', 'public', target_table);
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
  END LOOP;
END
$migration$;

DROP POLICY "equipment_batches_estoquista_update" ON "equipment_batches";
CREATE POLICY "equipment_batches_estoquista_update" ON "equipment_batches"
  AS PERMISSIVE FOR UPDATE
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO')
  )
  WITH CHECK (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO', 'CONCLUIDO')
    AND "updated_by" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
  );

DROP POLICY "demand_allocations_estoquista_update" ON "demand_allocations";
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
    AND "updated_by" = NULLIF(current_setting('app.current_actor_id', true), '')::uuid
    AND (
      "inventory_id" IS NULL
      OR EXISTS (
        SELECT 1 FROM "equipment_inventories" i
        WHERE i."id" = "demand_allocations"."inventory_id"
          AND i."batch_id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
      )
    )
    AND EXISTS (
      SELECT 1 FROM "equipment_batches" b
      WHERE b."id" = NULLIF(current_setting('app.current_equipment_batch_id', true), '')::uuid
        AND b."purchase_order_line_id" = "demand_allocations"."purchase_order_line_id"
        AND b."status" IN ('ABERTO', 'EM_RECEBIMENTO')
    )
  );
