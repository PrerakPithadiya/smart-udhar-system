-- CreateTable
CREATE TABLE `CreatedMember` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `password_hash` VARCHAR(191) NULL,
    `avatar` VARCHAR(191) NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'user',
    `organization_id` VARCHAR(191) NOT NULL,
    `creator_user_id` VARCHAR(191) NOT NULL,
    `creator_name` VARCHAR(191) NOT NULL,
    `join_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `CreatedMember_creator_user_id_idx`(`creator_user_id`),
    INDEX `CreatedMember_organization_id_idx`(`organization_id`),
    UNIQUE INDEX `CreatedMember_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CreatedMember` ADD CONSTRAINT `CreatedMember_creator_user_id_fkey` FOREIGN KEY (`creator_user_id`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
