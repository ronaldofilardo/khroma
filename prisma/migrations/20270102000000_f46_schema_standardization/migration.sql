-- Onda 4 (Slice 4.1): Padronizacao de comprimentos VARCHAR, enums de dominio e remocao de indices redundantes.
-- Zero operacoes destrutivas: apenas ampliacoes de VARCHAR e conversoes defensivas USING CASE para enums.

-- 1. Ampliacao de comprimentos VARCHAR (sem perda de dados)
ALTER TABLE "consumer_accounts" ALTER COLUMN "cep" TYPE VARCHAR(12);
ALTER TABLE "consumer_accounts" ALTER COLUMN "address_number" TYPE VARCHAR(40);
ALTER TABLE "consumer_accounts" ALTER COLUMN "phone" TYPE VARCHAR(40);
ALTER TABLE "consumer_accounts" ALTER COLUMN "email" TYPE VARCHAR(254);
ALTER TABLE "leads" ALTER COLUMN "phone" TYPE VARCHAR(40);

-- 2. Novos enums PostgreSQL e conversao defensiva
CREATE TYPE "distribution_line_invoice_status" AS ENUM (
  'AGUARDANDO_NF',
  'NF_INFORMADA',
  'NF_VALIDADA',
  'DISPENSADA'
);

ALTER TABLE "distribution_lines" ALTER COLUMN "invoice_status" DROP DEFAULT;
ALTER TABLE "distribution_lines"
  ALTER COLUMN "invoice_status" TYPE "distribution_line_invoice_status"
  USING (
    CASE
      WHEN "invoice_status" IN ('AGUARDANDO_NF', 'NF_INFORMADA', 'NF_VALIDADA', 'DISPENSADA')
        THEN "invoice_status"::"distribution_line_invoice_status"
      ELSE 'AGUARDANDO_NF'::"distribution_line_invoice_status"
    END
  );
ALTER TABLE "distribution_lines"
  ALTER COLUMN "invoice_status" SET DEFAULT 'AGUARDANDO_NF'::"distribution_line_invoice_status";

CREATE TYPE "person_type" AS ENUM ('PF', 'PJ');

ALTER TABLE "consumer_accounts"
  ALTER COLUMN "person_type" TYPE "person_type"
  USING (
    CASE
      WHEN UPPER(TRIM("person_type")) IN ('PF', 'PJ')
        THEN UPPER(TRIM("person_type"))::"person_type"
      ELSE NULL
    END
  );

CREATE TYPE "closing_dispute_reason_code" AS ENUM (
  'LICENCA_INATIVA',
  'EQUIPAMENTO_DEVOLVIDO',
  'VALOR_DIVERGENTE',
  'DUPLICIDADE',
  'CLIENTE_CANCELADO',
  'OUTRA'
);

ALTER TABLE "closing_report_disputes" ALTER COLUMN "reason_code" DROP DEFAULT;
ALTER TABLE "closing_report_disputes"
  ALTER COLUMN "reason_code" TYPE "closing_dispute_reason_code"
  USING (
    CASE
      WHEN "reason_code" IN (
        'LICENCA_INATIVA',
        'EQUIPAMENTO_DEVOLVIDO',
        'VALOR_DIVERGENTE',
        'DUPLICIDADE',
        'CLIENTE_CANCELADO',
        'OUTRA'
      )
        THEN "reason_code"::"closing_dispute_reason_code"
      ELSE 'OUTRA'::"closing_dispute_reason_code"
    END
  );
ALTER TABLE "closing_report_disputes"
  ALTER COLUMN "reason_code" SET DEFAULT 'OUTRA'::"closing_dispute_reason_code";

ALTER TABLE "asaas_events"
  ALTER COLUMN "environment" TYPE "integrator_asaas_environment"
  USING (
    CASE
      WHEN UPPER(TRIM("environment")) IN ('PRODUCTION', 'SANDBOX')
        THEN UPPER(TRIM("environment"))::"integrator_asaas_environment"
      ELSE NULL
    END
  );

-- 3. Remocao de indices redundantes (cobertos pelo prefixo esquerdo de indices compostos/unicos)
DROP INDEX IF EXISTS "product_service_links_hardware_id_idx";
DROP INDEX IF EXISTS "legal_acceptances_user_id_idx";
DROP INDEX IF EXISTS "equipment_request_fulfillments_request_id_idx";
DROP INDEX IF EXISTS "equipment_request_fulfillments_inventory_id_idx";
