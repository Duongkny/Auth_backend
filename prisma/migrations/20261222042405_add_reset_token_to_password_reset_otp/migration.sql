-- AlterTable
ALTER TABLE `passwordresetotp` ADD COLUMN `resetTokenExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `resetTokenHash` VARCHAR(255) NULL;
