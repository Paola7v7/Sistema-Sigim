-- DropIndex
DROP INDEX "incidents_location_idx";

-- AlterTable
ALTER TABLE "incident_reports" ADD COLUMN     "problemType" TEXT;
