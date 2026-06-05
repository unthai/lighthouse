-- AlterTable: add lastCursor and totalStoreProducts to BatchAudit
ALTER TABLE "BatchAudit" ADD COLUMN IF NOT EXISTS "lastCursor" TEXT;
ALTER TABLE "BatchAudit" ADD COLUMN IF NOT EXISTS "totalStoreProducts" INTEGER;
