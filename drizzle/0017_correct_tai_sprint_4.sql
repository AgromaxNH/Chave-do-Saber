-- A planilha oficial posiciona Danilo e Leocarlos no Sprint 4.
-- As variações "Conceição" e "da Conceição" são tratadas como o mesmo profissional.
UPDATE `professionals`
SET
  `house`='TAI',
  `unit`='Tailândia',
  `sprint`=4,
  `status`=CASE WHEN `progress` > 0 THEN 'Em andamento' ELSE `status` END,
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE LOWER(TRIM(`name`))='danilo souza soares';

UPDATE `professionals`
SET
  `house`='TAI',
  `unit`='Tailândia',
  `sprint`=4,
  `progress`=68,
  `status`='Em andamento',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE LOWER(TRIM(`name`)) IN (
  'leocarlos silva conceicao',
  'leocarlos silva conceição',
  'leocarlos silva da conceicao',
  'leocarlos silva da conceição'
);
