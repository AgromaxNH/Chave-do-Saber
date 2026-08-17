-- A planilha oficial posiciona Gabryel e Eduardo no Sprint 2.
-- O percentual consolidado permanece alinhado à aba de percentuais.
UPDATE `professionals`
SET
  `house`='STM',
  `unit`='Santarém',
  `sprint`=2,
  `progress`=32,
  `status`='Em andamento',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE LOWER(TRIM(`name`))='gabryel de jesus parente';

UPDATE `professionals`
SET
  `house`='STM',
  `unit`='Santarém',
  `sprint`=2,
  `progress`=61,
  `status`='Em andamento',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE LOWER(TRIM(`name`)) IN (
  'eduardo pablo da conceicao sousa',
  'eduardo pablo da conceição sousa'
);
