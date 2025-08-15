-- CreateEnum
CREATE TYPE "public"."SettlementStatus" AS ENUM ('PENDING', 'SETTLED', 'FAILED', 'CANCELLED');

-- AlterTable
ALTER TABLE "public"."Incident" ADD COLUMN     "chargeId" TEXT,
ADD COLUMN     "endToEndId" TEXT,
ADD COLUMN     "merchantId" TEXT,
ADD COLUMN     "payerDocument" TEXT,
ADD COLUMN     "providerId" TEXT,
ADD COLUMN     "scheduledFor" TIMESTAMP(3),
ADD COLUMN     "settledAt" TIMESTAMP(3),
ADD COLUMN     "settlementStatus" "public"."SettlementStatus";

-- CreateTable
CREATE TABLE "public"."Provider" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "apiBase" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Provider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PaymentAttempt" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "attemptNo" INTEGER NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responseAt" TIMESTAMP(3),
    "providerCode" TEXT,
    "providerMsg" TEXT,
    "success" BOOLEAN,
    "tid" TEXT,
    "endToEndId" TEXT,

    CONSTRAINT "PaymentAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Provider_slug_key" ON "public"."Provider"("slug");

-- CreateIndex
CREATE INDEX "Provider_name_idx" ON "public"."Provider"("name");

-- CreateIndex
CREATE INDEX "PaymentAttempt_incidentId_attemptNo_idx" ON "public"."PaymentAttempt"("incidentId", "attemptNo");

-- CreateIndex
CREATE INDEX "Incident_providerId_idx" ON "public"."Incident"("providerId");

-- CreateIndex
CREATE INDEX "Incident_tid_idx" ON "public"."Incident"("tid");

-- CreateIndex
CREATE INDEX "Incident_endToEndId_idx" ON "public"."Incident"("endToEndId");

-- CreateIndex
CREATE INDEX "Incident_chargeId_idx" ON "public"."Incident"("chargeId");

-- AddForeignKey
ALTER TABLE "public"."Incident" ADD CONSTRAINT "Incident_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "public"."Provider"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PaymentAttempt" ADD CONSTRAINT "PaymentAttempt_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "public"."Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
