ALTER TABLE "users"
  ADD COLUMN "document_encrypted" TEXT,
  ADD COLUMN "document_hash" TEXT;

CREATE UNIQUE INDEX "users_document_hash_key"
  ON "users"("document_hash");
