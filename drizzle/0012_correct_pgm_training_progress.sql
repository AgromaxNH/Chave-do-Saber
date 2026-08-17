-- Paragominas: correções validadas na base TT AG / Gestão de Docs.
-- Kauã concluiu integralmente o Sprint 1 e está oficialmente no Sprint 2.
UPDATE `professionals`
SET `sprint`=2, `status`='Em andamento', `active`=1, `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='seed-prof-14';
--> statement-breakpoint
INSERT OR IGNORE INTO `evaluation_progress`
(`id`,`professional_id`,`sprint`,`evaluation_type`,`status`,`updated_at`) VALUES
('pgm-kaua-s1-technical','seed-prof-14',1,'technical','OK',CURRENT_TIMESTAMP),
('pgm-kaua-s1-behavioral','seed-prof-14',1,'behavioral','OK',CURRENT_TIMESTAMP),
('pgm-kaua-s1-practical','seed-prof-14',1,'practical','OK',CURRENT_TIMESTAMP),
('pgm-kaua-s1-one-to-one','seed-prof-14',1,'one_to_one','OK',CURRENT_TIMESTAMP);
--> statement-breakpoint
-- Kauã: as dez práticas do Sprint 1 estão concluídas no TT AG.
-- Wesllyn e Jonas: A01PRA3 até A01PRA10 concluídos no TT AG.
INSERT OR IGNORE INTO `training_progress`
(`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`) VALUES
('pgm-kaua-A01PRA1','seed-prof-14','A01PRA1',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA2','seed-prof-14','A01PRA2',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA3','seed-prof-14','A01PRA3',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA4','seed-prof-14','A01PRA4',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA5','seed-prof-14','A01PRA5',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA6','seed-prof-14','A01PRA6',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA7','seed-prof-14','A01PRA7',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA8','seed-prof-14','A01PRA8',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA9','seed-prof-14','A01PRA9',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-kaua-A01PRA10','seed-prof-14','A01PRA10',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA3','doc-prof-wesllyn','A01PRA3',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA4','doc-prof-wesllyn','A01PRA4',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA5','doc-prof-wesllyn','A01PRA5',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA6','doc-prof-wesllyn','A01PRA6',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA7','doc-prof-wesllyn','A01PRA7',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA8','doc-prof-wesllyn','A01PRA8',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA9','doc-prof-wesllyn','A01PRA9',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-wesllyn-A01PRA10','doc-prof-wesllyn','A01PRA10',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA3','doc-prof-jonas','A01PRA3',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA4','doc-prof-jonas','A01PRA4',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA5','doc-prof-jonas','A01PRA5',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA6','doc-prof-jonas','A01PRA6',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA7','doc-prof-jonas','A01PRA7',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA8','doc-prof-jonas','A01PRA8',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA9','doc-prof-jonas','A01PRA9',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-jonas-A01PRA10','doc-prof-jonas','A01PRA10',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP);
--> statement-breakpoint
-- Francisco: os dez treinamentos práticos do Sprint 1 estão concluídos.
INSERT OR IGNORE INTO `training_progress`
(`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`) VALUES
('pgm-francisco-A01PRA1','doc-prof-francisco','A01PRA1',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA2','doc-prof-francisco','A01PRA2',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA3','doc-prof-francisco','A01PRA3',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA4','doc-prof-francisco','A01PRA4',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA5','doc-prof-francisco','A01PRA5',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA6','doc-prof-francisco','A01PRA6',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA7','doc-prof-francisco','A01PRA7',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA8','doc-prof-francisco','A01PRA8',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA9','doc-prof-francisco','A01PRA9',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP),
('pgm-francisco-A01PRA10','doc-prof-francisco','A01PRA10',1,'APROVADO',CURRENT_TIMESTAMP,'TT AG',CURRENT_TIMESTAMP);
--> statement-breakpoint
INSERT OR IGNORE INTO `practical_validations`
(`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
SELECT
  'legacy-' || tp.`professional_id` || '-' || tp.`training_code`,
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
WHERE tp.`professional_id` IN ('seed-prof-14','doc-prof-wesllyn','doc-prof-jonas','doc-prof-francisco')
  AND tp.`training_code` LIKE 'A01PRA%'
  AND tp.`status`='APROVADO';
--> statement-breakpoint
-- Recalcula o percentual dos quatro profissionais com TT NH + TT AG.
-- TT PA permanece fora porque nenhum deles está no Sprint 3.
UPDATE `professionals`
SET `progress` = ROUND(100.0 * (
  (SELECT COUNT(*) FROM `training_progress` tp
   WHERE tp.`professional_id`=`professionals`.`id`
     AND tp.`status`='APROVADO'
     AND COALESCE(UPPER(TRIM(tp.`source`)),'') <> 'TT PA'
     AND UPPER(TRIM(tp.`training_code`)) NOT IN
       ('A03WEB1','A03WEB2','A03WEB3','A03WEB4','A03WEB5','A03WEB6','A03WEB7','A03WEB8','A03WEB9','A03WEB10'))
  +
  (SELECT COUNT(*) FROM `evaluation_progress` ep
   WHERE ep.`professional_id`=`professionals`.`id` AND ep.`status`='OK')
) / 203.0),
`status`='Em andamento',
`updated_at`=CURRENT_TIMESTAMP
WHERE `id` IN ('seed-prof-14','doc-prof-wesllyn','doc-prof-jonas','doc-prof-francisco');
