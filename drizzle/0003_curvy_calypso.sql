CREATE TABLE `academy_imports` (
	`id` text PRIMARY KEY NOT NULL,
	`filename` text NOT NULL,
	`imported_by` text NOT NULL,
	`total_rows` integer DEFAULT 0 NOT NULL,
	`matched_rows` integer DEFAULT 0 NOT NULL,
	`changed_rows` integer DEFAULT 0 NOT NULL,
	`unmatched_rows` integer DEFAULT 0 NOT NULL,
	`status` text NOT NULL,
	`summary_json` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`applied_at` text
);
--> statement-breakpoint
CREATE TABLE `training_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`professional_id` text NOT NULL,
	`training_code` text NOT NULL,
	`sprint` integer NOT NULL,
	`status` text NOT NULL,
	`completed_at` text,
	`source` text DEFAULT 'CNHi Academy' NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
