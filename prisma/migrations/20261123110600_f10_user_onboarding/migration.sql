-- AlterTable
ALTER TABLE "users" ADD COLUMN     "onboarded_at" TIMESTAMPTZ(3),
ADD COLUMN     "onboarding_dismissed_at" TIMESTAMPTZ(3),
ADD COLUMN     "onboarding_completed_steps" TEXT[] DEFAULT ARRAY[]::TEXT[];
