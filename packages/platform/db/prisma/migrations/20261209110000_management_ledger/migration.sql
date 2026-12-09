-- Checkpoint 6: housing snapshot (via contract), management receipt numbers, receipt transaction refs (D-041).
-- AlterTable
ALTER TABLE "housing"."Receipt" ADD COLUMN     "transactionReference" TEXT;

-- AlterTable
ALTER TABLE "techverse"."Receipt" ADD COLUMN     "transactionReference" TEXT;

-- CreateTable
CREATE TABLE "management"."HousingSnapshot" (
    "id" UUID NOT NULL,
    "sourceEventId" UUID NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HousingSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HousingSnapshot_sourceEventId_key" ON "management"."HousingSnapshot"("sourceEventId");

-- CreateIndex
CREATE INDEX "HousingSnapshot_capturedAt_idx" ON "management"."HousingSnapshot"("capturedAt");


-- Receipt numbers for income recorded directly in TG Management (TGM-RCT-…).
CREATE SEQUENCE IF NOT EXISTS management.receipt_ref_seq;
GRANT USAGE, SELECT ON SEQUENCE management.receipt_ref_seq TO tv_app_management, tv_worker;

-- Explicit grants for the new table (default privileges also cover it).
GRANT SELECT, INSERT, UPDATE, DELETE ON management."HousingSnapshot" TO tv_app_management, tv_worker;
