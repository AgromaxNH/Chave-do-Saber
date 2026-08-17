UPDATE `portal_users` SET `email`='admin@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-1';
--> statement-breakpoint
UPDATE `portal_users` SET `email`='supervisor@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-2';
--> statement-breakpoint
UPDATE `portal_users` SET `email`='ana@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-3';
--> statement-breakpoint
UPDATE `portal_users` SET `email`='pgm@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-4';
--> statement-breakpoint
UPDATE `portal_users` SET `email`='stm@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-5';
--> statement-breakpoint
UPDATE `portal_users` SET `email`='tai@agromaxnh.com.br', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-user-6';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=3, `progress`=60, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-1';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=3, `progress`=61, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-4';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=3, `progress`=60, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-5';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=2, `progress`=36, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-14';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=1, `progress`=24, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id` IN ('doc-prof-wesllyn','doc-prof-jonas');
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=1, `progress`=28, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='doc-prof-francisco';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=2, `progress`=55, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-16';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=2, `progress`=31, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-23';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=1, `progress`=26, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='doc-prof-marcelo';
--> statement-breakpoint
UPDATE `professionals` SET `house`='STM', `unit`='Santarém', `sprint`=4, `progress`=58, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id`='seed-prof-21';
--> statement-breakpoint
UPDATE `professionals` SET `sprint`=4, `progress`=67, `status`='Em andamento', `updated_at`=CURRENT_TIMESTAMP WHERE `id` IN ('seed-prof-19','seed-prof-20','seed-prof-22');
