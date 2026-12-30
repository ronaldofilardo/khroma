-- Limit the stock role to open batches; completed/cancelled batches are not part of scanner access.
DROP POLICY "equipment_batches_estoquista_read" ON "equipment_batches";
CREATE POLICY "equipment_batches_estoquista_read" ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO')
  );
