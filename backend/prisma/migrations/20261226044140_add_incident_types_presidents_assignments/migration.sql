-- AlterTable
ALTER TABLE "incident_reports" ADD COLUMN     "incidentTypeId" TEXT;

-- AlterTable
ALTER TABLE "incidents" ADD COLUMN     "incidentTypeId" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "presidentId" TEXT;

-- CreateTable
CREATE TABLE "incident_types" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incident_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "presidents" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "documentId" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "presidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "president_assignments" (
    "id" TEXT NOT NULL,
    "presidentId" TEXT NOT NULL,
    "barrioId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "president_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "incident_types_categoryId_idx" ON "incident_types"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "incident_types_categoryId_name_key" ON "incident_types"("categoryId", "name");

-- CreateIndex
CREATE INDEX "presidents_email_idx" ON "presidents"("email");

-- CreateIndex
CREATE INDEX "president_assignments_presidentId_idx" ON "president_assignments"("presidentId");

-- CreateIndex
CREATE INDEX "president_assignments_barrioId_idx" ON "president_assignments"("barrioId");

-- CreateIndex
CREATE INDEX "president_assignments_isActive_idx" ON "president_assignments"("isActive");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_presidentId_fkey" FOREIGN KEY ("presidentId") REFERENCES "presidents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_incidentTypeId_fkey" FOREIGN KEY ("incidentTypeId") REFERENCES "incident_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_incidentTypeId_fkey" FOREIGN KEY ("incidentTypeId") REFERENCES "incident_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incident_types" ADD CONSTRAINT "incident_types_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "president_assignments" ADD CONSTRAINT "president_assignments_presidentId_fkey" FOREIGN KEY ("presidentId") REFERENCES "presidents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "president_assignments" ADD CONSTRAINT "president_assignments_barrioId_fkey" FOREIGN KEY ("barrioId") REFERENCES "barrios"("id") ON DELETE CASCADE ON UPDATE CASCADE;
