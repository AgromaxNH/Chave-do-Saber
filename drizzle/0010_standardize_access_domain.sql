UPDATE `portal_users`
SET `email` = substr(`email`, 1, instr(`email`, '@') - 1) || '@agromaxnh.com'
WHERE instr(`email`, '@') > 1
  AND `email` NOT LIKE '%@agromaxnh.com';
