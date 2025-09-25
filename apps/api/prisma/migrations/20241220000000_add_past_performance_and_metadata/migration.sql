-- CreateEnum
CREATE TYPE "DocumentSourceType_new" AS ENUM ('UPLOAD', 'GENERATED');
ALTER TABLE "documents" ALTER COLUMN "sourceType" TYPE "DocumentSourceType_new" USING ("sourceType"::text::"DocumentSourceType_new");
ALTER TYPE "DocumentSourceType" RENAME TO "DocumentSourceType_old";
ALTER TYPE "DocumentSourceType_new" RENAME TO "DocumentSourceType";
DROP TYPE "DocumentSourceType_old";

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "filename" TEXT,
ADD COLUMN     "checksum" TEXT;

-- CreateTable
CREATE TABLE "past_performance" (
    "id" TEXT NOT NULL,
    "agency" TEXT NOT NULL,
    "contractNo" TEXT,
    "period" TEXT,
    "value" TEXT,
    "contact" TEXT,
    "summary" TEXT,
    "documentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "past_performance_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "proposals" ADD COLUMN     "pastPerformance" JSONB;

-- CreateIndex
CREATE INDEX "past_performance_agency_idx" ON "past_performance"("agency");

-- CreateIndex
CREATE INDEX "past_performance_documentId_idx" ON "past_performance"("documentId");

-- AddForeignKey
ALTER TABLE "past_performance" ADD CONSTRAINT "past_performance_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
