CREATE TABLE `sprint_advancements` (
  `id` text PRIMARY KEY NOT NULL,
  `professional_id` text NOT NULL,
  `previous_sprint` integer NOT NULL,
  `new_sprint` integer NOT NULL,
  `advanced_by` text NOT NULL,
  `advanced_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX `sprint_advancements_professional_idx`
  ON `sprint_advancements` (`professional_id`, `advanced_at`);
