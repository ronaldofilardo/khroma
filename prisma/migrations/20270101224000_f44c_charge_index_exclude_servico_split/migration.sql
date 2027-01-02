-- F44c: Permite cobranças complementares de ativação (split = 'SERVICO') no mesmo mês
-- quando um boleto de ativação anterior já foi enviado ao cliente (activation-charge-tx-service).
-- Nenhuma linha de tabela é alterada.

DROP INDEX IF EXISTS "charges_active_account_period_split_uidx";

CREATE UNIQUE INDEX "charges_active_account_period_split_uidx"
  ON "charges" ("consumer_account_id", "period", "split")
  WHERE "deleted_at" IS NULL
    AND "status" IN ('EMITIDA', 'VENCIDA')
    AND "channel" <> 'INTEGRADOR_ASAAS'
    AND "split" <> 'SERVICO';
