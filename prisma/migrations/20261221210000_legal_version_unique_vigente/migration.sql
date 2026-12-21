-- Spec A (EGM): garante no máximo uma versão VIGENTE por documento jurídico.
CREATE UNIQUE INDEX IF NOT EXISTS "legal_document_versions_one_vigente_per_document_idx"
  ON "legal_document_versions" ("document_id")
  WHERE "status" = 'VIGENTE';
