-- Extend rooms with the metadata and shared workspace state used by the
-- study console: subject, objective, tasks, events, notes, timer, focus log.

ALTER TABLE `Room`
  ADD COLUMN `subject` VARCHAR(191) NOT NULL DEFAULT 'General',
  ADD COLUMN `goal` VARCHAR(191) NOT NULL DEFAULT '',
  ADD COLUMN `state` JSON NULL,
  ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- Chat messages can be longer than 191 characters.
ALTER TABLE `Message` MODIFY `content` TEXT NOT NULL;
