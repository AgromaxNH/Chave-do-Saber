-- Francisco: conclusão dos treinamentos do Sprint 1 confirmada pelo responsável.
-- A referência oficial é de 63 treinamentos CNHi e 16 treinamentos práticos.
WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 63
)
INSERT OR IGNORE INTO `training_progress`
(`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
SELECT
  'pgm-francisco-cnhi-s1-' || printf('%02d', n),
  'doc-prof-francisco',
  'A01CNHI' || printf('%02d', n),
  1,
  'APROVADO',
  CURRENT_TIMESTAMP,
  'CNHi Academy',
  CURRENT_TIMESTAMP
FROM seq;
--> statement-breakpoint
WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 16
)
INSERT OR IGNORE INTO `training_progress`
(`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
SELECT
  'pgm-francisco-pratico-s1-' || printf('%02d', n),
  'doc-prof-francisco',
  'A01PRA' || n,
  1,
  'APROVADO',
  CURRENT_TIMESTAMP,
  'TT AG',
  CURRENT_TIMESTAMP
FROM seq;
--> statement-breakpoint
INSERT OR IGNORE INTO `practical_validations`
(`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
SELECT
  'legacy-doc-prof-francisco-' || tp.`training_code`,
  tp.`professional_id`,
  tp.`training_code`,
  1,
  'BASE_TT_AG',
  NULL,
  'Treinamento já validado na base TT AG.',
  'VALIDADO',
  'Importação da base TT AG',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM `training_progress` tp
WHERE tp.`professional_id`='doc-prof-francisco'
  AND tp.`training_code` LIKE 'A01PRA%'
  AND tp.`status`='APROVADO';
--> statement-breakpoint
UPDATE `professionals`
SET
  `sprint`=1,
  `progress`=23,
  `status`='Treinamentos concluídos · documento 1:1 pendente',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='doc-prof-francisco';
