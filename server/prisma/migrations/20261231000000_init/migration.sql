-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "FacilityType" AS ENUM ('UTD', 'BDRS');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF', 'DONOR_OFFICER', 'LAB_OFFICER');

-- CreateEnum
CREATE TYPE "ComponentType" AS ENUM ('PRBC', 'TC', 'FFP');

-- CreateEnum
CREATE TYPE "ComponentStatus" AS ENUM ('AVAILABLE', 'QUARANTINED', 'ALLOCATED', 'DISTRIBUTED', 'EXPIRED', 'DISCARDED');

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A', 'B', 'AB', 'O');

-- CreateEnum
CREATE TYPE "Rhesus" AS ENUM ('POSITIVE', 'NEGATIVE');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('NEW', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('ROUTINE', 'URGENT', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "BagEligibility" AS ENUM ('PENDING', 'ELIGIBLE', 'NOT_ELIGIBLE');

-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('PREPARING', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED');

-- CreateTable
CREATE TABLE "facilities" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FacilityType" NOT NULL,
    "address" TEXT,
    "phone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "roles" "Role"[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "facilityId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hospitals" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hospitals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cooling_equipments" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT,
    "minTemperature" DOUBLE PRECISION NOT NULL,
    "maxTemperature" DOUBLE PRECISION NOT NULL,
    "location" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cooling_equipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "temperature_logs" (
    "id" SERIAL NOT NULL,
    "equipmentId" INTEGER NOT NULL,
    "temperature" DOUBLE PRECISION NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "isExcursion" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "recordedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "temperature_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donors" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "bloodGroup" "BloodGroup" NOT NULL,
    "rhesus" "Rhesus" NOT NULL,
    "phone" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "address" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "donors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "donation_events" (
    "id" SERIAL NOT NULL,
    "donorId" INTEGER NOT NULL,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "hemoglobin" DOUBLE PRECISION NOT NULL,
    "systolic" INTEGER,
    "diastolic" INTEGER,
    "volume" INTEGER NOT NULL,
    "isAccepted" BOOLEAN NOT NULL DEFAULT true,
    "rejectionNote" TEXT,
    "recordedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "donation_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whole_blood_bags" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "donationEventId" INTEGER NOT NULL,
    "bloodGroup" "BloodGroup" NOT NULL,
    "rhesus" "Rhesus" NOT NULL,
    "volume" INTEGER NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "eligibility" "BagEligibility" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whole_blood_bags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_tests" (
    "id" SERIAL NOT NULL,
    "bagId" INTEGER NOT NULL,
    "testName" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "confirmedBloodGroup" "BloodGroup",
    "confirmedRhesus" "Rhesus",
    "testedAt" TIMESTAMP(3) NOT NULL,
    "testedById" INTEGER,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_tests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blood_components" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "type" "ComponentType" NOT NULL,
    "bloodGroup" "BloodGroup" NOT NULL,
    "rhesus" "Rhesus" NOT NULL,
    "volume" DOUBLE PRECISION NOT NULL,
    "productionDate" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "source" TEXT NOT NULL,
    "status" "ComponentStatus" NOT NULL DEFAULT 'AVAILABLE',
    "bagId" INTEGER,
    "equipmentId" INTEGER,
    "requestLineId" INTEGER,
    "discardedAt" TIMESTAMP(3),
    "discardReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blood_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "component_status_logs" (
    "id" SERIAL NOT NULL,
    "componentId" INTEGER NOT NULL,
    "status" "ComponentStatus" NOT NULL,
    "reason" TEXT,
    "changedById" INTEGER,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "component_status_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blood_requests" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "hospitalId" INTEGER NOT NULL,
    "requestedById" INTEGER NOT NULL,
    "status" "RequestStatus" NOT NULL DEFAULT 'NEW',
    "urgency" "Urgency" NOT NULL DEFAULT 'ROUTINE',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blood_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blood_request_lines" (
    "id" SERIAL NOT NULL,
    "requestId" INTEGER NOT NULL,
    "componentType" "ComponentType" NOT NULL,
    "bloodGroup" "BloodGroup" NOT NULL,
    "rhesus" "Rhesus" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "fulfilledQuantity" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "blood_request_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipments" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "hospitalId" INTEGER NOT NULL,
    "requestId" INTEGER,
    "coolBoxId" INTEGER,
    "status" "ShipmentStatus" NOT NULL DEFAULT 'PREPARING',
    "departedAt" TIMESTAMP(3),
    "arrivedAt" TIMESTAMP(3),
    "departureTemp" DOUBLE PRECISION,
    "arrivalTemp" DOUBLE PRECISION,
    "createdById" INTEGER,
    "receivedById" INTEGER,
    "receivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_items" (
    "id" SERIAL NOT NULL,
    "shipmentId" INTEGER NOT NULL,
    "componentId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "hospitals_code_key" ON "hospitals"("code");

-- CreateIndex
CREATE UNIQUE INDEX "cooling_equipments_code_key" ON "cooling_equipments"("code");

-- CreateIndex
CREATE INDEX "temperature_logs_equipmentId_recordedAt_idx" ON "temperature_logs"("equipmentId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "donors_code_key" ON "donors"("code");

-- CreateIndex
CREATE INDEX "donation_events_donorId_eventDate_idx" ON "donation_events"("donorId", "eventDate");

-- CreateIndex
CREATE UNIQUE INDEX "whole_blood_bags_code_key" ON "whole_blood_bags"("code");

-- CreateIndex
CREATE UNIQUE INDEX "whole_blood_bags_donationEventId_key" ON "whole_blood_bags"("donationEventId");

-- CreateIndex
CREATE INDEX "lab_tests_bagId_idx" ON "lab_tests"("bagId");

-- CreateIndex
CREATE UNIQUE INDEX "blood_components_code_key" ON "blood_components"("code");

-- CreateIndex
CREATE INDEX "blood_components_type_status_idx" ON "blood_components"("type", "status");

-- CreateIndex
CREATE INDEX "blood_components_bloodGroup_rhesus_status_idx" ON "blood_components"("bloodGroup", "rhesus", "status");

-- CreateIndex
CREATE INDEX "blood_components_expiresAt_idx" ON "blood_components"("expiresAt");

-- CreateIndex
CREATE INDEX "component_status_logs_componentId_changedAt_idx" ON "component_status_logs"("componentId", "changedAt");

-- CreateIndex
CREATE UNIQUE INDEX "blood_requests_code_key" ON "blood_requests"("code");

-- CreateIndex
CREATE INDEX "blood_requests_hospitalId_status_idx" ON "blood_requests"("hospitalId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_code_key" ON "shipments"("code");

-- CreateIndex
CREATE INDEX "shipments_hospitalId_status_idx" ON "shipments"("hospitalId", "status");

-- CreateIndex
CREATE INDEX "shipment_items_shipmentId_idx" ON "shipment_items"("shipmentId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "facilities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temperature_logs" ADD CONSTRAINT "temperature_logs_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "cooling_equipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temperature_logs" ADD CONSTRAINT "temperature_logs_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_events" ADD CONSTRAINT "donation_events_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "donors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation_events" ADD CONSTRAINT "donation_events_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whole_blood_bags" ADD CONSTRAINT "whole_blood_bags_donationEventId_fkey" FOREIGN KEY ("donationEventId") REFERENCES "donation_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_tests" ADD CONSTRAINT "lab_tests_bagId_fkey" FOREIGN KEY ("bagId") REFERENCES "whole_blood_bags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_tests" ADD CONSTRAINT "lab_tests_testedById_fkey" FOREIGN KEY ("testedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_components" ADD CONSTRAINT "blood_components_bagId_fkey" FOREIGN KEY ("bagId") REFERENCES "whole_blood_bags"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_components" ADD CONSTRAINT "blood_components_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "cooling_equipments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_components" ADD CONSTRAINT "blood_components_requestLineId_fkey" FOREIGN KEY ("requestLineId") REFERENCES "blood_request_lines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "component_status_logs" ADD CONSTRAINT "component_status_logs_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "blood_components"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "component_status_logs" ADD CONSTRAINT "component_status_logs_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_requests" ADD CONSTRAINT "blood_requests_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blood_request_lines" ADD CONSTRAINT "blood_request_lines_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "blood_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "blood_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_coolBoxId_fkey" FOREIGN KEY ("coolBoxId") REFERENCES "cooling_equipments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_receivedById_fkey" FOREIGN KEY ("receivedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_items" ADD CONSTRAINT "shipment_items_shipmentId_fkey" FOREIGN KEY ("shipmentId") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_items" ADD CONSTRAINT "shipment_items_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "blood_components"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

