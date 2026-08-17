-- Leonardo Pire Martinez pertence a Santarém e está no Sprint 4,
-- avançando em direção ao Sprint 5 conforme a consolidação da planilha.
UPDATE `professionals`
SET
  `house`='STM',
  `unit`='Santarém',
  `sprint`=4,
  `progress`=68,
  `status`='Em andamento',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE LOWER(TRIM(`name`))='leonardo pire martinez';
