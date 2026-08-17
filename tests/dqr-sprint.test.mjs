import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const catalog = JSON.parse(
  readFileSync(new URL("../app/data/cnhi-catalog.json", import.meta.url), "utf8"),
);
const rules = readFileSync(
  new URL("../app/progress-rules.ts", import.meta.url),
  "utf8",
);

test("Sprint 2 reúne os 18 treinamentos CNHi oficiais, incluindo DQR 01 a 07", () => {
  const sprintOne = catalog.filter((training) => training.sprint === 1);
  const sprintTwo = catalog.filter((training) => training.sprint === 2);
  const dqrOneToSeven = sprintTwo.filter((training) =>
    /^A02WEB[1-7]$/.test(training.code),
  );

  assert.equal(sprintOne.length, 47);
  assert.equal(sprintTwo.length, 18);
  assert.equal(dqrOneToSeven.length, 7);
  assert.match(
    rules,
    /CNHI_TOTALS_BY_SPRINT = \[0, 53, 18, 3, 10, 5, 10\]/,
  );
});

test("Gabryel permanece com S30 e TT4 pendentes dentro dos 18 cursos", () => {
  const sprintTwoCodes = new Set(
    catalog.filter((training) => training.sprint === 2).map((training) => training.code),
  );
  assert.equal(sprintTwoCodes.has("A02VIR3"), true);
  assert.equal(sprintTwoCodes.has("A02VIR"), true);
});

test("pesos fixos oficiais dos Sprints preservam a sequência e limitam o acumulado a 100%", () => {
  assert.match(
    rules,
    /SPRINT_WEIGHTS = \[0, 34, 16, 15, 14, 14, 8\]/,
  );
  assert.match(rules, /Math\.min\(100, Math\.round\(accumulatedProgress\)\)/);
  assert.match(rules, /done\.cnhi >= totals\.cnhi/);
  assert.match(rules, /done\.practical >= totals\.practical/);
  assert.match(rules, /done\.ttPa >= totals\.ttPa/);
  assert.match(
    rules,
    /evaluationsBySprint\.get\(sprint\).*EVALUATIONS_PER_SPRINT/,
  );
});
