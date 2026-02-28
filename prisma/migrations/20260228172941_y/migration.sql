/*
  Warnings:

  - A unique constraint covering the columns `[code,user_id]` on the table `Item` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[bill_number,user_id]` on the table `UdhaarTransaction` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX `Item_code_key` ON `item`;

-- DropIndex
DROP INDEX `UdhaarTransaction_bill_number_key` ON `udhaartransaction`;

-- CreateIndex
CREATE UNIQUE INDEX `Item_code_user_id_key` ON `Item`(`code`, `user_id`);

-- CreateIndex
CREATE UNIQUE INDEX `UdhaarTransaction_bill_number_user_id_key` ON `UdhaarTransaction`(`bill_number`, `user_id`);
