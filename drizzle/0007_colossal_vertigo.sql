CREATE TABLE `practical_validations` (
	`id` text PRIMARY KEY NOT NULL,
	`professional_id` text NOT NULL,
	`training_code` text NOT NULL,
	`sprint` integer NOT NULL,
	`evidence_type` text NOT NULL,
	`os_number` text,
	`justification` text,
	`status` text DEFAULT 'VALIDADO' NOT NULL,
	`validated_by` text NOT NULL,
	`validated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `practical_validations_professional_training_unique` ON `practical_validations` (`professional_id`,`training_code`);