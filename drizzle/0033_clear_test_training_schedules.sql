-- Remove as programações e o histórico criados durante a configuração inicial.
-- O usuário confirmou que nenhum cronograma operacional legítimo foi cadastrado
-- antes desta limpeza. Conclusões, validações e progresso ficam preservados.
DELETE FROM `training_schedule_history`;
DELETE FROM `training_schedules`;
