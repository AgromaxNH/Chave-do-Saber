-- Percentuais acumulados confirmados manualmente pelo responsável do programa.
UPDATE `professionals`
SET `progress`=68, `updated_at`=CURRENT_TIMESTAMP
WHERE `id` IN ('seed-prof-19','seed-prof-20','seed-prof-22');

UPDATE `professionals`
SET `progress`=32, `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='seed-prof-23';

UPDATE `professionals`
SET `progress`=36, `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='seed-prof-14';

UPDATE `professionals`
SET `progress`=25, `updated_at`=CURRENT_TIMESTAMP
WHERE `id` IN ('doc-prof-jonas','doc-prof-wesllyn');

UPDATE `professionals`
SET `progress`=27, `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='doc-prof-francisco';

UPDATE `professionals`
SET `progress`=26, `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='doc-prof-marcelo';
