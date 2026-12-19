-- F38: Schema expand-only de geolocalização de equipamentos em duas camadas
-- (InstallationLocation com GPS + raio, e camada lógica: subdivisão, ponto, check-in).

-- 1. Novo estado no enum activation_status
ALTER TYPE "activation_status" ADD VALUE IF NOT EXISTS 'AGUARDANDO_LOCALIZACAO';

-- 2. Novos enums de geolocalização
CREATE TYPE "location_proof_method" AS ENUM ('QR_CODE', 'SERIAL_MANUAL', 'BATCH_LIST');
CREATE TYPE "location_checkin_kind" AS ENUM ('REGISTER', 'VALIDATE');
CREATE TYPE "location_checkin_outcome" AS ENUM (
  'VALID',
  'INTERNAL_QR_ONLY',
  'OUT_OF_RANGE_CONFIRMED',
  'RELOCATED',
  'NO_SIGNAL_EXCEPTION'
);
CREATE TYPE "location_subdivision_kind" AS ENUM ('TORRE', 'BLOCO', 'ANDAR', 'SUBSOLO', 'SETOR', 'OUTRO');

-- 3. Configuração global de políticas de geolocalização (editável apenas pelo SUPORTE)
CREATE TABLE "geolocation_policy_configs" (
  "id" UUID NOT NULL,
  "max_register_accuracy_meters" INTEGER NOT NULL DEFAULT 30,
  "default_point_radius_meters" INTEGER NOT NULL DEFAULT 50,
  "max_point_radius_meters" INTEGER NOT NULL DEFAULT 500,
  "large_radius_warning_meters" INTEGER NOT NULL DEFAULT 200,
  "pending_location_sla_hours" INTEGER NOT NULL DEFAULT 48,
  "offline_queue_max_hours" INTEGER NOT NULL DEFAULT 48,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "updated_by" UUID,
  CONSTRAINT "geolocation_policy_configs_pkey" PRIMARY KEY ("id")
);

-- 4. Camada geográfica: Local de Instalação (âncora GPS + raio + prazo opcional)
CREATE TABLE "installation_locations" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "consumer_account_id" UUID NOT NULL,
  "name" VARCHAR(160) NOT NULL,
  "latitude" DECIMAL(10,8),
  "longitude" DECIMAL(11,8),
  "accuracy_meters" DOUBLE PRECISION,
  "radius_meters" INTEGER NOT NULL DEFAULT 50,
  "address_snapshot" VARCHAR(300),
  "expires_at" TIMESTAMPTZ(3),
  "anchored_at" TIMESTAMPTZ(3),
  "anchored_by" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,
  "deleted_at" TIMESTAMPTZ(3),
  CONSTRAINT "installation_locations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "installation_locations_consumer_account_id_fkey"
    FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "installation_locations_organization_id_deleted_at_idx"
  ON "installation_locations"("organization_id", "deleted_at");
CREATE INDEX "installation_locations_consumer_account_id_deleted_at_idx"
  ON "installation_locations"("consumer_account_id", "deleted_at");

-- 5. Camada lógica opcional: Subdivisão (Torre, Bloco, Andar, Subsolo, Setor)
CREATE TABLE "location_subdivisions" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "location_id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "kind" "location_subdivision_kind" NOT NULL DEFAULT 'OUTRO',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "deleted_at" TIMESTAMPTZ(3),
  CONSTRAINT "location_subdivisions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "location_subdivisions_location_id_fkey"
    FOREIGN KEY ("location_id") REFERENCES "installation_locations"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "location_subdivisions_organization_id_idx"
  ON "location_subdivisions"("organization_id");
CREATE INDEX "location_subdivisions_location_id_deleted_at_idx"
  ON "location_subdivisions"("location_id", "deleted_at");

-- 6. Camada lógica: Ponto de Instalação (ambiente onde o equipamento está fixado)
CREATE TABLE "installation_points" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "location_id" UUID NOT NULL,
  "subdivision_id" UUID,
  "name" VARCHAR(160) NOT NULL,
  "is_indoor" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "deleted_at" TIMESTAMPTZ(3),
  CONSTRAINT "installation_points_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "installation_points_location_id_fkey"
    FOREIGN KEY ("location_id") REFERENCES "installation_locations"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "installation_points_subdivision_id_fkey"
    FOREIGN KEY ("subdivision_id") REFERENCES "location_subdivisions"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "installation_points_organization_id_idx"
  ON "installation_points"("organization_id");
CREATE INDEX "installation_points_location_id_deleted_at_idx"
  ON "installation_points"("location_id", "deleted_at");
CREATE INDEX "installation_points_subdivision_id_idx"
  ON "installation_points"("subdivision_id");

-- 7. Eventos de check-in sob demanda (minimização LGPD: sem latitude/longitude)
CREATE TABLE "location_checkins" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "consumer_account_id" UUID NOT NULL,
  "location_id" UUID NOT NULL,
  "point_id" UUID,
  "kind" "location_checkin_kind" NOT NULL,
  "outcome" "location_checkin_outcome" NOT NULL,
  "actor_user_id" UUID NOT NULL,
  "accuracy_meters" DOUBLE PRECISION,
  "distance_meters" DOUBLE PRECISION,
  "is_indoor" BOOLEAN NOT NULL DEFAULT false,
  "proof_method" "location_proof_method" NOT NULL,
  "reason" VARCHAR(500),
  "captured_at" TIMESTAMPTZ(3) NOT NULL,
  "synced_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "was_offline" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "location_checkins_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "location_checkins_consumer_account_id_fkey"
    FOREIGN KEY ("consumer_account_id") REFERENCES "consumer_accounts"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "location_checkins_location_id_fkey"
    FOREIGN KEY ("location_id") REFERENCES "installation_locations"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "location_checkins_point_id_fkey"
    FOREIGN KEY ("point_id") REFERENCES "installation_points"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "location_checkins_organization_id_captured_at_idx"
  ON "location_checkins"("organization_id", "captured_at");
CREATE INDEX "location_checkins_consumer_account_id_captured_at_idx"
  ON "location_checkins"("consumer_account_id", "captured_at");
CREATE INDEX "location_checkins_location_id_idx"
  ON "location_checkins"("location_id");

-- 8. Vínculo entre check-in e equipamentos conferidos/relocados
CREATE TABLE "location_checkin_items" (
  "id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "checkin_id" UUID NOT NULL,
  "contract_item_id" UUID NOT NULL,
  "proof_method" "location_proof_method" NOT NULL,
  "previous_point_id" UUID,
  "relocation_reason" VARCHAR(500),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "location_checkin_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "location_checkin_items_checkin_id_fkey"
    FOREIGN KEY ("checkin_id") REFERENCES "location_checkins"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "location_checkin_items_contract_item_id_fkey"
    FOREIGN KEY ("contract_item_id") REFERENCES "contract_items"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "location_checkin_items_organization_id_idx"
  ON "location_checkin_items"("organization_id");
CREATE INDEX "location_checkin_items_checkin_id_idx"
  ON "location_checkin_items"("checkin_id");
CREATE INDEX "location_checkin_items_contract_item_id_idx"
  ON "location_checkin_items"("contract_item_id");

-- 9. Colunas expand-only em contract_items
ALTER TABLE "contract_items"
  ADD COLUMN IF NOT EXISTS "installation_point_id" UUID,
  ADD COLUMN IF NOT EXISTS "last_location_validated_at" TIMESTAMPTZ(3),
  ADD COLUMN IF NOT EXISTS "last_location_validated_by" UUID,
  ADD COLUMN IF NOT EXISTS "location_proof_method" "location_proof_method",
  ADD COLUMN IF NOT EXISTS "location_bypass_reason" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "require_strong_proof" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "contract_items"
  ADD CONSTRAINT "contract_items_installation_point_id_fkey"
  FOREIGN KEY ("installation_point_id") REFERENCES "installation_points"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "contract_items_installation_point_id_idx"
  ON "contract_items"("installation_point_id");
