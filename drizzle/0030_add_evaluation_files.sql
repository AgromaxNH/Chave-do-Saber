CREATE TABLE `evaluation_files` (
	`id` text PRIMARY KEY NOT NULL, `professional_id` text NOT NULL, `sprint` integer NOT NULL,
	`evaluation_type` text NOT NULL, `object_key` text NOT NULL, `filename` text NOT NULL,
	`content_type` text NOT NULL, `size_bytes` integer NOT NULL, `uploaded_by` text NOT NULL,
	`uploaded_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `evaluation_files_professional_sprint_type_unique` ON `evaluation_files` (`professional_id`,`sprint`,`evaluation_type`);
