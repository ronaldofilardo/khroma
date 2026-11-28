-- AlterTable
ALTER TABLE "contract_items" ADD COLUMN     "latitude" DECIMAL(10,8),
ADD COLUMN     "longitude" DECIMAL(11,8),
ADD COLUMN     "accuracy_meters" DOUBLE PRECISION,
ADD COLUMN     "installed_at" TIMESTAMPTZ(3),
ADD COLUMN     "installed_by" UUID,
ADD COLUMN     "address_snapshot" VARCHAR(300);
