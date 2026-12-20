-- AlterTable
ALTER TABLE "incident_reports" ADD COLUMN     "barrioId" TEXT,
ADD COLUMN     "reportedById" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "barrioId" TEXT;

-- CreateTable
CREATE TABLE "barrios" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "barrios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "barrios_name_key" ON "barrios"("name");

-- CreateIndex
CREATE INDEX "incident_reports_barrioId_idx" ON "incident_reports"("barrioId");

-- CreateIndex
CREATE INDEX "users_barrioId_idx" ON "users"("barrioId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_barrioId_fkey" FOREIGN KEY ("barrioId") REFERENCES "barrios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_barrioId_fkey" FOREIGN KEY ("barrioId") REFERENCES "barrios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
