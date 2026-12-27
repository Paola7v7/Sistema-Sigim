-- AlterEnum
CREATE TYPE "VerificationResolution" AS ENUM ('RESUELTA', 'NO_RESUELTA', 'SOLO_VERIFICADA');

-- AlterTable
ALTER TABLE "incident_assignments" ADD COLUMN "resolutionStatus" "VerificationResolution";
