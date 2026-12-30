-- UPDATE checks the table's SELECT policy for the new row; the scanner must retain
-- visibility of the batch it just completed so the status transition can commit.
DROP POLICY "equipment_batches_estoquista_read" ON "equipment_batches";
CREATE POLICY "equipment_batches_estoquista_read" ON "equipment_batches"
  AS PERMISSIVE FOR SELECT
  USING (
    current_setting('app.current_scope', true) = 'ESTOQUISTA'
    AND "status" IN ('ABERTO', 'EM_RECEBIMENTO', 'CONCLUIDO')
  );
