-- CreateTable
CREATE TABLE `facilities` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `type` ENUM('UTD', 'BDRS') NOT NULL,
    `address` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `facilityId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `userId` INTEGER NOT NULL,
    `role` ENUM('ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF', 'DONOR_OFFICER', 'LAB_OFFICER') NOT NULL,

    PRIMARY KEY (`userId`, `role`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hospitals` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NULL,
    `address` VARCHAR(191) NULL,
    `phone` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `hospitals_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cooling_equipments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NULL,
    `minTemperature` DOUBLE NOT NULL,
    `maxTemperature` DOUBLE NOT NULL,
    `location` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `cooling_equipments_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `temperature_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `equipmentId` INTEGER NOT NULL,
    `temperature` DOUBLE NOT NULL,
    `recordedAt` DATETIME(3) NOT NULL,
    `isExcursion` BOOLEAN NOT NULL DEFAULT false,
    `note` VARCHAR(191) NULL,
    `recordedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `temperature_logs_equipmentId_recordedAt_idx`(`equipmentId`, `recordedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `donors` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `bloodGroup` ENUM('A', 'B', 'AB', 'O') NOT NULL,
    `rhesus` ENUM('POSITIVE', 'NEGATIVE') NOT NULL,
    `phone` VARCHAR(191) NULL,
    `dateOfBirth` DATETIME(3) NULL,
    `address` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `donors_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `donation_events` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `donorId` INTEGER NOT NULL,
    `eventDate` DATETIME(3) NOT NULL,
    `hemoglobin` DOUBLE NOT NULL,
    `systolic` INTEGER NULL,
    `diastolic` INTEGER NULL,
    `volume` INTEGER NOT NULL,
    `isAccepted` BOOLEAN NOT NULL DEFAULT true,
    `rejectionNote` VARCHAR(191) NULL,
    `recordedById` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `donation_events_donorId_eventDate_idx`(`donorId`, `eventDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `whole_blood_bags` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `donationEventId` INTEGER NOT NULL,
    `bloodGroup` ENUM('A', 'B', 'AB', 'O') NOT NULL,
    `rhesus` ENUM('POSITIVE', 'NEGATIVE') NOT NULL,
    `volume` INTEGER NOT NULL,
    `collectedAt` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NULL,
    `eligibility` ENUM('PENDING', 'ELIGIBLE', 'NOT_ELIGIBLE') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `whole_blood_bags_code_key`(`code`),
    UNIQUE INDEX `whole_blood_bags_donationEventId_key`(`donationEventId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `lab_tests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bagId` INTEGER NOT NULL,
    `testName` VARCHAR(191) NOT NULL,
    `result` VARCHAR(191) NOT NULL,
    `confirmedBloodGroup` ENUM('A', 'B', 'AB', 'O') NULL,
    `confirmedRhesus` ENUM('POSITIVE', 'NEGATIVE') NULL,
    `testedAt` DATETIME(3) NOT NULL,
    `testedById` INTEGER NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `lab_tests_bagId_idx`(`bagId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blood_components` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `type` ENUM('PRBC', 'TC', 'FFP') NOT NULL,
    `bloodGroup` ENUM('A', 'B', 'AB', 'O') NOT NULL,
    `rhesus` ENUM('POSITIVE', 'NEGATIVE') NOT NULL,
    `volume` DOUBLE NOT NULL,
    `productionDate` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `source` VARCHAR(191) NOT NULL,
    `status` ENUM('AVAILABLE', 'QUARANTINED', 'ALLOCATED', 'DISTRIBUTED', 'EXPIRED', 'DISCARDED') NOT NULL DEFAULT 'AVAILABLE',
    `bagId` INTEGER NULL,
    `equipmentId` INTEGER NULL,
    `requestLineId` INTEGER NULL,
    `discardedAt` DATETIME(3) NULL,
    `discardReason` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `blood_components_code_key`(`code`),
    INDEX `blood_components_type_status_idx`(`type`, `status`),
    INDEX `blood_components_bloodGroup_rhesus_status_idx`(`bloodGroup`, `rhesus`, `status`),
    INDEX `blood_components_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `component_status_logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `componentId` INTEGER NOT NULL,
    `status` ENUM('AVAILABLE', 'QUARANTINED', 'ALLOCATED', 'DISTRIBUTED', 'EXPIRED', 'DISCARDED') NOT NULL,
    `reason` VARCHAR(191) NULL,
    `changedById` INTEGER NULL,
    `changedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `component_status_logs_componentId_changedAt_idx`(`componentId`, `changedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blood_requests` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `hospitalId` INTEGER NOT NULL,
    `requestedById` INTEGER NOT NULL,
    `status` ENUM('NEW', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED') NOT NULL DEFAULT 'NEW',
    `urgency` ENUM('ROUTINE', 'URGENT', 'EMERGENCY') NOT NULL DEFAULT 'ROUTINE',
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `blood_requests_code_key`(`code`),
    INDEX `blood_requests_hospitalId_status_idx`(`hospitalId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `blood_request_lines` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `requestId` INTEGER NOT NULL,
    `componentType` ENUM('PRBC', 'TC', 'FFP') NOT NULL,
    `bloodGroup` ENUM('A', 'B', 'AB', 'O') NOT NULL,
    `rhesus` ENUM('POSITIVE', 'NEGATIVE') NOT NULL,
    `quantity` INTEGER NOT NULL,
    `fulfilledQuantity` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipments` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `code` VARCHAR(191) NOT NULL,
    `hospitalId` INTEGER NOT NULL,
    `requestId` INTEGER NULL,
    `coolBoxId` INTEGER NULL,
    `status` ENUM('PREPARING', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED') NOT NULL DEFAULT 'PREPARING',
    `departedAt` DATETIME(3) NULL,
    `arrivedAt` DATETIME(3) NULL,
    `departureTemp` DOUBLE NULL,
    `arrivalTemp` DOUBLE NULL,
    `createdById` INTEGER NULL,
    `receivedById` INTEGER NULL,
    `receivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `shipments_code_key`(`code`),
    INDEX `shipments_hospitalId_status_idx`(`hospitalId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipment_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `shipmentId` INTEGER NOT NULL,
    `componentId` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `shipment_items_shipmentId_idx`(`shipmentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_facilityId_fkey` FOREIGN KEY (`facilityId`) REFERENCES `facilities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `temperature_logs` ADD CONSTRAINT `temperature_logs_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `cooling_equipments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `temperature_logs` ADD CONSTRAINT `temperature_logs_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donation_events` ADD CONSTRAINT `donation_events_donorId_fkey` FOREIGN KEY (`donorId`) REFERENCES `donors`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `donation_events` ADD CONSTRAINT `donation_events_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `whole_blood_bags` ADD CONSTRAINT `whole_blood_bags_donationEventId_fkey` FOREIGN KEY (`donationEventId`) REFERENCES `donation_events`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lab_tests` ADD CONSTRAINT `lab_tests_bagId_fkey` FOREIGN KEY (`bagId`) REFERENCES `whole_blood_bags`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `lab_tests` ADD CONSTRAINT `lab_tests_testedById_fkey` FOREIGN KEY (`testedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_components` ADD CONSTRAINT `blood_components_bagId_fkey` FOREIGN KEY (`bagId`) REFERENCES `whole_blood_bags`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_components` ADD CONSTRAINT `blood_components_equipmentId_fkey` FOREIGN KEY (`equipmentId`) REFERENCES `cooling_equipments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_components` ADD CONSTRAINT `blood_components_requestLineId_fkey` FOREIGN KEY (`requestLineId`) REFERENCES `blood_request_lines`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `component_status_logs` ADD CONSTRAINT `component_status_logs_componentId_fkey` FOREIGN KEY (`componentId`) REFERENCES `blood_components`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `component_status_logs` ADD CONSTRAINT `component_status_logs_changedById_fkey` FOREIGN KEY (`changedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_requests` ADD CONSTRAINT `blood_requests_hospitalId_fkey` FOREIGN KEY (`hospitalId`) REFERENCES `hospitals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_requests` ADD CONSTRAINT `blood_requests_requestedById_fkey` FOREIGN KEY (`requestedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `blood_request_lines` ADD CONSTRAINT `blood_request_lines_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `blood_requests`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_hospitalId_fkey` FOREIGN KEY (`hospitalId`) REFERENCES `hospitals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_requestId_fkey` FOREIGN KEY (`requestId`) REFERENCES `blood_requests`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_coolBoxId_fkey` FOREIGN KEY (`coolBoxId`) REFERENCES `cooling_equipments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_receivedById_fkey` FOREIGN KEY (`receivedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipment_items` ADD CONSTRAINT `shipment_items_shipmentId_fkey` FOREIGN KEY (`shipmentId`) REFERENCES `shipments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipment_items` ADD CONSTRAINT `shipment_items_componentId_fkey` FOREIGN KEY (`componentId`) REFERENCES `blood_components`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
