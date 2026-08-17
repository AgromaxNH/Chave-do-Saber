-- Gabryel ainda não concluiu estes dois treinamentos CNHi do Sprint 2.
-- A remoção preserva o catálogo oficial (14 treinamentos) e corrige o
-- realizado individual para 12/14, inclusive no progresso ponderado.
DELETE FROM `training_progress`
WHERE `professional_id` = 'seed-prof-23'
  AND `training_code` IN ('A02VIR3', 'A02VIR');

