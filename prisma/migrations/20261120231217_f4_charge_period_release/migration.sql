-- DropIndex
DROP INDEX "charges_consumer_account_id_period_key";

-- CreateIndex
CREATE INDEX "charges_consumer_account_id_period_idx" ON "charges"("consumer_account_id", "period");
