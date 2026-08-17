-- Francisco possui 47 treinamentos CNHi aplicáveis no Sprint 1.
-- Remove somente os registros artificiais 48 a 63 criados pela referência anterior.
DELETE FROM `training_progress`
WHERE `professional_id`='doc-prof-francisco'
  AND `sprint`=1
  AND `source`='CNHi Academy'
  AND `training_code` IN (
    'A01CNHI48','A01CNHI49','A01CNHI50','A01CNHI51',
    'A01CNHI52','A01CNHI53','A01CNHI54','A01CNHI55',
    'A01CNHI56','A01CNHI57','A01CNHI58','A01CNHI59',
    'A01CNHI60','A01CNHI61','A01CNHI62','A01CNHI63'
  );
--> statement-breakpoint
UPDATE `professionals`
SET
  `sprint`=1,
  `status`='Treinamentos concluídos · documento 1:1 pendente',
  `active`=1,
  `updated_at`=CURRENT_TIMESTAMP
WHERE `id`='doc-prof-francisco';
