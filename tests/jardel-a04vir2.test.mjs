import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const adjustments = fs.readFileSync(
  new URL("../app/cnhi-adjustments.ts", import.meta.url),
  "utf8",
);
const academyImport = fs.readFileSync(
  new URL("../app/api/academy-import/route.ts", import.meta.url),
  "utf8",
);
const migration = fs.readFileSync(
  new URL("../drizzle/0032_complete_jardel_a04vir2.sql", import.meta.url),
  "utf8",
);

test("keeps Jardel A04VIR2 approved in profile loads", () => {
  assert.match(adjustments, /JARDEL OLIVEIRA LIMA/);
  assert.match(adjustments, /approveCodes\(db, professional\.id, 4, \["A04VIR2"\]\)/);
});

test("persists Jardel A04VIR2 in the deployed database", () => {
  assert.match(migration, /'seed-prof-5','A04VIR2',4,'APROVADO'/);
});

test("does not force Jardel A04VIR2 back to pending on academy imports", () => {
  assert.doesNotMatch(academyImport, /seed-prof-5[^\n]+A04VIR2/);
});
