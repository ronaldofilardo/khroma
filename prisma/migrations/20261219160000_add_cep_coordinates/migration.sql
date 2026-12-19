-- CreateEnum
CREATE TYPE "cep_geocode_status" AS ENUM ('FOUND', 'NO_COORDS', 'NOT_FOUND');

-- CreateTable (Exceção R-24: catálogo público global de CEPs sem dado pessoal, sem RLS)
CREATE TABLE "cep_coordinates" (
    "cep" CHAR(8) NOT NULL,
    "status" "cep_geocode_status" NOT NULL,
    "latitude" DECIMAL(10,8),
    "longitude" DECIMAL(11,8),
    "city" VARCHAR(120),
    "state" CHAR(2),
    "provider" VARCHAR(40) NOT NULL,
    "fetched_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "cep_coordinates_pkey" PRIMARY KEY ("cep")
);

-- CreateIndex
CREATE INDEX "cep_coordinates_expires_at_idx" ON "cep_coordinates"("expires_at");
