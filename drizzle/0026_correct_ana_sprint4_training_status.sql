-- Ajustes validados para os profissionais de Ananindeua no Sprint 4.
-- O catálogo prático oficial do Sprint 4 possui 14 itens (A04PRA1 a A04PRA14).

DELETE FROM `training_progress`
WHERE `professional_id` IN ('seed-prof-1', 'seed-prof-4', 'seed-prof-5')
  AND `sprint`=4
  AND (`training_code` LIKE 'A04PRA%' OR `training_code`='A04VIR2');

DELETE FROM `practical_validations`
WHERE `professional_id` IN ('seed-prof-1', 'seed-prof-4', 'seed-prof-5')
  AND `sprint`=4;

-- João Vitor: 10/10 treinamentos de parceiros do Sprint 3.
INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-joao-pa-1','seed-prof-1','A03WEB1',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-2','seed-prof-1','A03WEB2',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-3','seed-prof-1','A03WEB3',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-4','seed-prof-1','A03WEB4',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-5','seed-prof-1','A03WEB5',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-6','seed-prof-1','A03WEB6',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-7','seed-prof-1','A03WEB7',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-8','seed-prof-1','A03WEB8',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-9','seed-prof-1','A03WEB9',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP),
  ('ana-joao-pa-10','seed-prof-1','A03WEB10',3,'APROVADO',CURRENT_TIMESTAMP,'TT PA',CURRENT_TIMESTAMP)
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=excluded.`sprint`, `status`='APROVADO', `completed_at`=excluded.`completed_at`,
  `source`='TT PA', `updated_at`=CURRENT_TIMESTAMP;

-- João Vitor: todos os 14 treinamentos práticos do Sprint 4.
INSERT INTO `practical_validations`
  (`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
VALUES
  ('ana-joao-s4-01','seed-prof-1','A04PRA1',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-02','seed-prof-1','A04PRA2',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-03','seed-prof-1','A04PRA3',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-04','seed-prof-1','A04PRA4',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-05','seed-prof-1','A04PRA5',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-06','seed-prof-1','A04PRA6',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-07','seed-prof-1','A04PRA7',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-08','seed-prof-1','A04PRA8',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-09','seed-prof-1','A04PRA9',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-10','seed-prof-1','A04PRA10',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-11','seed-prof-1','A04PRA11',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-12','seed-prof-1','A04PRA12',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-13','seed-prof-1','A04PRA13',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP),
  ('ana-joao-s4-14','seed-prof-1','A04PRA14',4,'NAO_SE_APLICA',NULL,'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);

INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-joao-progress-s4-01','seed-prof-1','A04PRA1',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-02','seed-prof-1','A04PRA2',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-03','seed-prof-1','A04PRA3',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-04','seed-prof-1','A04PRA4',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-05','seed-prof-1','A04PRA5',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-06','seed-prof-1','A04PRA6',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-07','seed-prof-1','A04PRA7',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-08','seed-prof-1','A04PRA8',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-09','seed-prof-1','A04PRA9',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-10','seed-prof-1','A04PRA10',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-11','seed-prof-1','A04PRA11',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-12','seed-prof-1','A04PRA12',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-13','seed-prof-1','A04PRA13',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP),
  ('ana-joao-progress-s4-14','seed-prof-1','A04PRA14',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP);

-- Roberth: somente A04PRA6 concluído nos práticos; A04VIR2 permanece pendente (8/9 CNHi).
INSERT INTO `practical_validations`
  (`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
VALUES
  ('ana-roberth-s4-pra6','seed-prof-4','A04PRA6',4,'NAO_SE_APLICA',NULL,
   'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);

INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-roberth-progress-s4-pra6','seed-prof-4','A04PRA6',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP);

-- Jardel: somente A04PRA13 concluído nos práticos.
INSERT INTO `practical_validations`
  (`id`,`professional_id`,`training_code`,`sprint`,`evidence_type`,`os_number`,`justification`,`status`,`validated_by`,`validated_at`,`updated_at`)
VALUES
  ('ana-jardel-s4-pra13','seed-prof-5','A04PRA13',4,'NAO_SE_APLICA',NULL,
   'Conclusão confirmada pelo responsável do programa','VALIDADO','Administrador Geral',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);

INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('ana-jardel-progress-s4-pra13','seed-prof-5','A04PRA13',4,'APROVADO',CURRENT_TIMESTAMP,'Validação do supervisor',CURRENT_TIMESTAMP);
