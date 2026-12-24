-- Phase 4b Contract (LGPD Data Minimization):
-- Drops legacy plaintext PII columns from consumer_accounts after full backfill
-- to document_encrypted/document_hash and responsible_cpf_encrypted/responsible_cpf_hash
-- (verified doc_missing_enc = 0, cpf_missing_enc = 0 in neondb on 2026-12-24).

ALTER TABLE "consumer_accounts"
  DROP COLUMN IF EXISTS "document",
  DROP COLUMN IF EXISTS "responsible_cpf";
