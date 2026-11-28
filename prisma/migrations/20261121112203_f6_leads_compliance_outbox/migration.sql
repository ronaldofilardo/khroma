-- CreateEnum
CREATE TYPE "lead_status" AS ENUM ('NEW', 'UNROUTED', 'ASSIGNED', 'CONVERTED', 'DISCARDED', 'DUPLICATE');

-- CreateEnum
CREATE TYPE "ddd_responsible_type" AS ENUM ('GESTOR', 'DISTRIBUIDOR', 'INTEGRADOR');

-- CreateEnum
CREATE TYPE "legal_document_type" AS ENUM ('TERMOS_DE_USO', 'POLITICA_PRIVACIDADE', 'CONTRATO_GESTOR', 'CONTRATO_INTEGRADOR', 'CONTRATO_CONSUMIDOR', 'AUTORIZACAO_RESPONSAVEL');

-- CreateEnum
CREATE TYPE "legal_version_status" AS ENUM ('RASCUNHO', 'PENDENTE_VALIDACAO_JURIDICA', 'VIGENTE', 'SUBSTITUIDA');

-- CreateEnum
CREATE TYPE "guardian_relation" AS ENUM ('PAI', 'MAE', 'TUTOR_LEGAL');

-- CreateEnum
CREATE TYPE "outbox_status" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "ddd_routes" (
    "id" UUID NOT NULL,
    "ddd" CHAR(2) NOT NULL,
    "region_name" VARCHAR(100) NOT NULL,
    "responsible_type" "ddd_responsible_type" NOT NULL,
    "responsible_org_id" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ddd_routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "origin" VARCHAR(80) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "ddd" CHAR(2),
    "message" VARCHAR(1000),
    "status" "lead_status" NOT NULL DEFAULT 'NEW',
    "assigned_org_id" UUID,
    "assigned_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_events" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "actor_id" UUID,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_documents" (
    "id" UUID NOT NULL,
    "type" "legal_document_type" NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "legal_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_document_versions" (
    "id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "version" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "status" "legal_version_status" NOT NULL DEFAULT 'PENDENTE_VALIDACAO_JURIDICA',
    "published_by" UUID,
    "published_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_document_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legal_acceptances" (
    "id" UUID NOT NULL,
    "version_id" UUID NOT NULL,
    "user_id" UUID,
    "subject_email" VARCHAR(254) NOT NULL,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(512),
    "accepted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "legal_acceptances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guardian_links" (
    "id" UUID NOT NULL,
    "minor_full_name" VARCHAR(160) NOT NULL,
    "minor_document_encrypted" TEXT,
    "minor_document_hash" TEXT,
    "guardian_full_name" VARCHAR(160) NOT NULL,
    "guardian_document_encrypted" TEXT,
    "guardian_document_hash" TEXT,
    "relation" "guardian_relation" NOT NULL,
    "verified_at" TIMESTAMPTZ(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "guardian_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" UUID NOT NULL,
    "event_type" VARCHAR(80) NOT NULL,
    "target_system" VARCHAR(40) NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "outbox_status" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" VARCHAR(500),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatched_at" TIMESTAMPTZ(3),

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ddd_routes_ddd_key" ON "ddd_routes"("ddd");

-- CreateIndex
CREATE INDEX "ddd_routes_active_idx" ON "ddd_routes"("active");

-- CreateIndex
CREATE INDEX "ddd_routes_responsible_org_id_idx" ON "ddd_routes"("responsible_org_id");

-- CreateIndex
CREATE INDEX "leads_email_created_at_idx" ON "leads"("email", "created_at");

-- CreateIndex
CREATE INDEX "leads_phone_created_at_idx" ON "leads"("phone", "created_at");

-- CreateIndex
CREATE INDEX "leads_ddd_status_idx" ON "leads"("ddd", "status");

-- CreateIndex
CREATE INDEX "leads_assigned_org_id_status_idx" ON "leads"("assigned_org_id", "status");

-- CreateIndex
CREATE INDEX "lead_events_lead_id_created_at_idx" ON "lead_events"("lead_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "legal_documents_type_key" ON "legal_documents"("type");

-- CreateIndex
CREATE UNIQUE INDEX "legal_document_versions_document_id_version_key" ON "legal_document_versions"("document_id", "version");

-- CreateIndex
CREATE INDEX "legal_acceptances_subject_email_version_id_idx" ON "legal_acceptances"("subject_email", "version_id");

-- CreateIndex
CREATE INDEX "guardian_links_guardian_document_hash_idx" ON "guardian_links"("guardian_document_hash");

-- CreateIndex
CREATE INDEX "guardian_links_minor_document_hash_idx" ON "guardian_links"("minor_document_hash");

-- CreateIndex
CREATE INDEX "outbox_events_status_created_at_idx" ON "outbox_events"("status", "created_at");

-- AddForeignKey
ALTER TABLE "lead_events" ADD CONSTRAINT "lead_events_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_document_versions" ADD CONSTRAINT "legal_document_versions_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "legal_documents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "legal_document_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
