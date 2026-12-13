-- F36.3: Data de acerto do integrador e prazos de fechamento configurados pelo SUPORTE.

ALTER TABLE "organizations" ADD COLUMN "settlement_day" INTEGER;

ALTER TABLE "organizations" ADD CONSTRAINT "organizations_settlement_day_range"
  CHECK ("settlement_day" IS NULL OR ("settlement_day" BETWEEN 1 AND 31));

CREATE TABLE "support_deadline_configs" (
  "id" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "contestation_days" INTEGER NOT NULL,
  "min_days_before_due" INTEGER NOT NULL,
  "valid_from" TIMESTAMPTZ(3) NOT NULL,
  "valid_to" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,
  "created_by" UUID,
  "updated_by" UUID,

  CONSTRAINT "support_deadline_configs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "support_deadline_configs_days_range" CHECK (
    "contestation_days" BETWEEN 0 AND 60 AND "min_days_before_due" BETWEEN 0 AND 60
  )
);

CREATE UNIQUE INDEX "support_deadline_configs_version_key"
  ON "support_deadline_configs"("version");

CREATE INDEX "support_deadline_configs_valid_from_idx"
  ON "support_deadline_configs"("valid_from");
