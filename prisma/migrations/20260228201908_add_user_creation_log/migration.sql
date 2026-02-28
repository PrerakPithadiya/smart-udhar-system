-- CreateTable
CREATE TABLE `UserCreationLog` (
    `id` VARCHAR(191) NOT NULL,
    `creator_user_id` VARCHAR(191) NOT NULL,
    `created_user_id` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `UserCreationLog_creator_user_id_idx`(`creator_user_id`),
    INDEX `UserCreationLog_created_user_id_idx`(`created_user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `UserCreationLog` ADD CONSTRAINT `UserCreationLog_creator_user_id_fkey` FOREIGN KEY (`creator_user_id`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserCreationLog` ADD CONSTRAINT `UserCreationLog_created_user_id_fkey` FOREIGN KEY (`created_user_id`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
