-- Conclusão confirmada pelo responsável do programa: Jardel concluiu o
-- treinamento de válvulas remotas do Sprint 4 e passa a totalizar 9/10 CNHi.
INSERT INTO `training_progress`
  (`id`,`professional_id`,`training_code`,`sprint`,`status`,`completed_at`,`source`,`updated_at`)
VALUES
  ('jardel-a04vir2-confirmed','seed-prof-5','A04VIR2',4,'APROVADO',CURRENT_TIMESTAMP,'CNHi Academy · ajuste validado',CURRENT_TIMESTAMP)
ON CONFLICT(`professional_id`,`training_code`) DO UPDATE SET
  `sprint`=4,
  `status`='APROVADO',
  `completed_at`=CURRENT_TIMESTAMP,
  `source`='CNHi Academy · ajuste validado',
  `updated_at`=CURRENT_TIMESTAMP;
--> statement-breakpoint
