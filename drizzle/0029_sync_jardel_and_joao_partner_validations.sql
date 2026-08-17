-- Sincronização final confirmada para os profissionais de Ananindeua.
--
-- Jardel: A04VIR2 permanece como a única pendência do catálogo CNHi do
-- Sprint 4. A04PRE1 pertence ao treinamento removido do catálogo e não pode
-- continuar completando artificialmente o indicador 9/9.
DELETE FROM `training_progress`
WHERE `professional_id`='seed-prof-5'
  AND `training_code` IN ('A04VIR2', 'A04PRE1');
--> statement-breakpoint

-- João Vitor: os 10 treinamentos de parceiros já concluídos no perfil também
-- ficam registrados como OK na aba de validação.
INSERT INTO `practical_validations`
  (`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
VALUES
  ('ana-joao-pa-validation-01','seed-prof-1','A03WEB1',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-02','seed-prof-1','A03WEB2',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-03','seed-prof-1','A03WEB3',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-04','seed-prof-1','A03WEB4',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-05','seed-prof-1','A03WEB5',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-06','seed-prof-1','A03WEB6',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-07','seed-prof-1','A03WEB7',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-08','seed-prof-1','A03WEB8',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-09','seed-prof-1','A03WEB9',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-pa-validation-10','seed-prof-1','A03WEB10',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada no perfil profissional','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=3,
  `evidence_type`='NAO_SE_APLICA',
  `os_number`=NULL,
  `justification`='Conclusão confirmada no perfil profissional',
  `status`='VALIDADO',
  `validated_by`='Administrador Geral',
  `validated_at`=CURRENT_TIMESTAMP,
  `updated_at`=CURRENT_TIMESTAMP;
--> statement-breakpoint

-- Mantém o perfil e a validação alimentados pela mesma confirmação.
INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
SELECT
  'partner-sync-' || `professional_id` || '-' || `training_code`,
  `professional_id`,
  `training_code`,
  3,
  'APROVADO',
  COALESCE(`validated_at`, CURRENT_TIMESTAMP),
  'TT PA',
  CURRENT_TIMESTAMP
FROM `practical_validations`
WHERE `professional_id`='seed-prof-1'
  AND `sprint`=3
  AND `training_code` LIKE 'A03WEB%'
  AND `status`='VALIDADO'
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=3,
  `status`='APROVADO',
  `completed_at`=COALESCE(`training_progress`.`completed_at`, excluded.`completed_at`),
  `source`='TT PA',
  `updated_at`=CURRENT_TIMESTAMP;
