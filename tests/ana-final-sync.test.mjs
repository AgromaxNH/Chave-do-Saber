import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const migration = fs.readFileSync(
  new URL("../drizzle/0029_sync_jardel_and_joao_partner_validations.sql", import.meta.url),
  "utf8",
);

test("keeps Jardel at 8/9 by removing the pending and obsolete records", () => {
  assert.match(migration, /professional_id`='seed-prof-5'/);
  assert.match(migration, /training_code` IN \('A04VIR2', 'A04PRE1'\)/);
});

test("marks all ten João Vitor partner trainings as validated", () => {
  const codes = [...migration.matchAll(/'seed-prof-1','(A03WEB\d+)',3,'NAO_SE_APLICA'/g)]
    .map((match) => match[1]);
  assert.deepEqual(codes, [
    "A03WEB1", "A03WEB2", "A03WEB3", "A03WEB4", "A03WEB5",
    "A03WEB6", "A03WEB7", "A03WEB8", "A03WEB9", "A03WEB10",
  ]);
  assert.match(migration, /status`='VALIDADO'/);
});
