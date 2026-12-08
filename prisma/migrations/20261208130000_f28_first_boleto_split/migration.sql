-- F28: 1º boleto da 1ª licença com opção único vs separado (equipamentos × serviços).

CREATE TYPE "charge_split" AS ENUM ('UNICO', 'EQUIPAMENTO', 'SERVICO');

ALTER TABLE "charges" ADD COLUMN "split" "charge_split" NOT NULL DEFAULT 'UNICO';

ALTER TABLE "consumer_accounts" ADD COLUMN "activation_split" BOOLEAN NOT NULL DEFAULT true;
