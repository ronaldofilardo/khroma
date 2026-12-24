-- Índice parcial aditivo para acelerar leitura dos últimos sinais XEQMATE
-- em loadXeqmateSignalsByAccounts (P6 — zero mudança de contrato).
CREATE INDEX IF NOT EXISTS "outbox_events_xeqmate_created_at_idx"
  ON "outbox_events" ("target_system", "created_at" DESC)
  WHERE "target_system" = 'XEQMATE';
