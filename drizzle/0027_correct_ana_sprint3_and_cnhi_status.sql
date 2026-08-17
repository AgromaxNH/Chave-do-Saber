-- Correções confirmadas para Ananindeua:
-- Roberth concluiu os 9 treinamentos CNHi; Jardel permanece com 8/9.
-- O Sprint 3 possui 14 treinamentos práticos e João Vitor concluiu todos.

INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-roberth-a04vir2-corrected','seed-prof-4','A04VIR2',4,'APROVADO',CURRENT_TIMESTAMP,'CNHi Academy',CURRENT_TIMESTAMP)
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=4,
  `status`='APROVADO',
  `completed_at`=COALESCE(`training_progress`.`completed_at`, CURRENT_TIMESTAMP),
  `source`='CNHi Academy',
  `updated_at`=CURRENT_TIMESTAMP;
--> statement-breakpoint

DELETE FROM `training_progress`
WHERE `professional_id`='seed-prof-5'
  AND `training_code`='A04VIR2';
--> statement-breakpoint

DELETE FROM `practical_validations`
WHERE `professional_id`='seed-prof-1'
  AND `sprint`=3
  AND `training_code` LIKE 'A03PRA%';
--> statement-breakpoint

DELETE FROM `training_progress`
WHERE `professional_id`='seed-prof-1'
  AND `sprint`=3
  AND `training_code` LIKE 'A03PRA%';
--> statement-breakpoint

INSERT INTO `practical_validations`
  (`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
VALUES
  ('ana-joao-s3-01','seed-prof-1','A03PRA1',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-02','seed-prof-1','A03PRA2',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-03','seed-prof-1','A03PRA3',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-04','seed-prof-1','A03PRA4',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-05','seed-prof-1','A03PRA5',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-06','seed-prof-1','A03PRA6',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-07','seed-prof-1','A03PRA7',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-08','seed-prof-1','A03PRA8',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-09','seed-prof-1','A03PRA9',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-10','seed-prof-1','A03PRA10',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-11','seed-prof-1','A03PRA11',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-12','seed-prof-1','A03PRA12',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-13','seed-prof-1','A03PRA13',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s3-14','seed-prof-1','A03PRA14',3,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);
--> statement-breakpoint

INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-joao-progress-s3-01','seed-prof-1','A03PRA1',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-02','seed-prof-1','A03PRA2',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-03','seed-prof-1','A03PRA3',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-04','seed-prof-1','A03PRA4',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-05','seed-prof-1','A03PRA5',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-06','seed-prof-1','A03PRA6',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-07','seed-prof-1','A03PRA7',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-08','seed-prof-1','A03PRA8',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-09','seed-prof-1','A03PRA9',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-10','seed-prof-1','A03PRA10',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-11','seed-prof-1','A03PRA11',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-12','seed-prof-1','A03PRA12',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-13','seed-prof-1','A03PRA13',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s3-14','seed-prof-1','A03PRA14',3,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP);
