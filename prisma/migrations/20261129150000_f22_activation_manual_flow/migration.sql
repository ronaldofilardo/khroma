-- AlterTable charges: fluxo manual de ativação da 1ª licença
-- Etapa 1 (solicitação) nasce sem boleto; Etapa 2 grava o envio e o vencimento;
-- Etapa 3 grava o relato de pagamento do integrador; Etapa 4 quita e ativa.
ALTER TABLE "charges"
  ADD COLUMN "boleto_sent_at" TIMESTAMPTZ(3),
  ADD COLUMN "boleto_reference" VARCHAR(120),
  ADD COLUMN "integrator_reported_paid_at" TIMESTAMPTZ(3);
