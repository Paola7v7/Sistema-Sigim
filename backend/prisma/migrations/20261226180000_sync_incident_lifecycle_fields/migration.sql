-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('PENDIENTE', 'EN_VERIFICACION', 'VERIFICACION_ENVIADA', 'APROBADA', 'RECHAZADA', 'REQUIERE_NUEVA_VERIFICACION', 'CANCELADA');

-- AlterEnum
BEGIN;
CREATE TYPE "IncidentStatus_new" AS ENUM ('REGISTRADA', 'PENDIENTE_REVISION', 'VALIDADA', 'ASIGNADA', 'EN_VERIFICACION', 'VERIFICACION_ENVIADA', 'EN_REVISION_ENCARGADO', 'REQUIERE_NUEVA_VERIFICACION', 'APROBADA', 'CERRADA', 'RECHAZADA');
ALTER TABLE "public"."incidents" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "incidents" ALTER COLUMN "status" TYPE "IncidentStatus_new" USING ("status"::text::"IncidentStatus_new");
ALTER TABLE "incident_status_history" ALTER COLUMN "fromStatus" TYPE "IncidentStatus_new" USING ("fromStatus"::text::"IncidentStatus_new");
ALTER TABLE "incident_status_history" ALTER COLUMN "toStatus" TYPE "IncidentStatus_new" USING ("toStatus"::text::"IncidentStatus_new");
ALTER TYPE "IncidentStatus" RENAME TO "IncidentStatus_old";
ALTER TYPE "IncidentStatus_new" RENAME TO "IncidentStatus";
DROP TYPE "public"."IncidentStatus_old";
ALTER TABLE "incidents" ALTER COLUMN "status" SET DEFAULT 'REGISTRADA';
COMMIT;

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'VERIFICACION_ENVIADA';
ALTER TYPE "NotificationType" ADD VALUE 'VERIFICACION_APROBADA';
ALTER TYPE "NotificationType" ADD VALUE 'VERIFICACION_RECHAZADA';
ALTER TYPE "NotificationType" ADD VALUE 'NUEVA_VERIFICACION_SOLICITADA';
ALTER TYPE "NotificationType" ADD VALUE 'INCIDENCIA_CERRADA';

-- AlterTable
ALTER TABLE "incident_assignments" ADD COLUMN     "reviewNotes" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "status" "AssignmentStatus" NOT NULL DEFAULT 'PENDIENTE',
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "verificationExists" BOOLEAN,
ADD COLUMN     "verificationNotes" TEXT;

-- AlterTable
ALTER TABLE "incidents" ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "closedById" TEXT,
ALTER COLUMN "status" SET DEFAULT 'REGISTRADA';

-- CreateIndex
CREATE INDEX "incident_assignments_assigneeId_idx" ON "incident_assignments"("assigneeId");

-- CreateIndex
CREATE INDEX "incident_assignments_status_idx" ON "incident_assignments"("status");

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_assignments" ADD CONSTRAINT "incident_assignments_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
