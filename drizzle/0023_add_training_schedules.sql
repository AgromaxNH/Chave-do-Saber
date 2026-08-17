CREATE TABLE `training_schedules` (
  `id` text PRIMARY KEY NOT NULL,
  `professional_id` text NOT NULL,
  `training_code` text NOT NULL,
  `planned_date` text NOT NULL,
  `created_by` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_by` text NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `training_schedules_professional_training_unique`
ON `training_schedules` (`professional_id`,`training_code`);
--> statement-breakpoint
CREATE TABLE `training_schedule_history` (
  `id` text PRIMARY KEY NOT NULL,
  `schedule_id` text NOT NULL,
  `professional_id` text NOT NULL,
  `training_code` text NOT NULL,
  `previous_date` text,
  `new_date` text NOT NULL,
  `changed_by` text NOT NULL,
  `action` text NOT NULL,
  `changed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
