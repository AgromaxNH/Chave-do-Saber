UPDATE `portal_users`
SET `email` = substr(`email`, 1, instr(`email`, '@') - 1) || '@agromaxnh.com.br'
WHERE instr(`email`, '@') > 0
  AND `email` NOT LIKE '%@agromaxnh.com.br';
