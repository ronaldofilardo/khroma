-- A2: Novos ativos nascem DESLIGADO; activation_status default acompanha DESATIVADO.
ALTER TABLE "contract_items" ALTER COLUMN "activation_status" SET DEFAULT 'DESATIVADO';
