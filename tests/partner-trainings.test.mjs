import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const trainings = JSON.parse(
  await readFile(new URL("../app/data/trainings.json", import.meta.url), "utf8"),
);
const partnerTrainings = trainings.filter(
  (training) => training.sprint === 3 && /^A03WEB\d+$/.test(training.code),
);
const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");

test("keeps all partner trainings exclusive to Sprint 3", () => {
  assert.equal(partnerTrainings.length, 10);
  assert.ok(partnerTrainings.every((training) => training.sprint === 3));
  assert.equal(new Set(partnerTrainings.map((training) => training.code)).size, 10);
});

test("shows partner trainings in the Sprint 3 training research catalog", () => {
  assert.match(
    pageSource,
    /const trainingCatalog = \[\.\.\.cnhiCatalog, \.\.\.practicalTrainings, \.\.\.partnerTrainings\]/,
  );
  assert.match(pageSource, /selectedSprint === 3 && <button className=\{trainingTypeFilter === "Parceiro"/);
  assert.match(pageSource, /trainingTypeFilter === "Todos" \|\| t\.type === trainingTypeFilter/);
  assert.match(pageSource, /Parceiro · TT PA · Sprint 3/);
});
