-- Permite salvar termos comerciais em rascunho (locked_at NULL) ate o envio
-- da 1a solicitacao de equipamento ao Gestor/Suporte ou 1a ativacao/cobranca.
ALTER TABLE "integrator_account_margin_defaults"
  ALTER COLUMN "locked_at" DROP NOT NULL,
  ALTER COLUMN "locked_at" DROP DEFAULT;
