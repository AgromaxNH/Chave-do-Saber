-- Confirmação final dos registros validados para Ananindeua.
-- Jardel: 8/9 CNHi no Sprint 4, com A04VIR2 como única pendência.
DELETE FROM `training_progress`
WHERE `professional_id`='seed-prof-5'
  AND `training_code`='A04VIR2';
--> statement-breakpoint

-- Mantém no perfil profissional as mesmas práticas já aprovadas na validação:
-- João Vitor: todas as 14 práticas do Sprint 3;
-- Roberth: A04PRA6 do Sprint 4;
-- Jardel: A04PRA13 do Sprint 4.
INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
SELECT
  'profile-sync-' || `professional_id` || '-' || `training_code`,
  `professional_id`,
  `training_code`,
  `sprint`,
  'APROVADO',
  COALESCE(`validated_at`, CURRENT_TIMESTAMP),
  'Validação do supervisor',
  CURRENT_TIMESTAMP
FROM `practical_validations`
WHERE `status`='VALIDADO'
  AND (
    (`professional_id`='seed-prof-1' AND `sprint`=3 AND `training_code` LIKE 'A03PRA%')
    OR (`professional_id`='seed-prof-4' AND `training_code`='A04PRA6')
    OR (`professional_id`='seed-prof-5' AND `training_code`='A04PRA13')
  )
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=excluded.`sprint`,
  `status`='APROVADO',
  `completed_at`=COALESCE(`training_progress`.`completed_at`, excluded.`completed_at`),
  `source`='Validação do supervisor',
  `updated_at`=CURRENT_TIMESTAMP;
