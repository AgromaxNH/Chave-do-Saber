type CompletedTraining = {
  training_code: string;
  sprint: number;
  source?: string | null;
  completed_at?: string | null;
};

// Quantidades obtidas pelo casamento CÓDIGO → cabeçalhos existentes na BASE CNHI.
// MyNewHolland não entra enquanto não existir coluna/data correspondente na base.
// Os módulos DQR 01 a 07 pertencem ao Sprint 2, conforme a estrutura
// oficial validada do programa (18 treinamentos CNHi no total).
export const CNHI_TOTALS_BY_SPRINT = [0, 53, 18, 3, 9, 6, 10] as const;
export const PRACTICAL_TOTALS_BY_SPRINT = [0, 10, 11, 14, 15, 21, 4] as const;
export const EVALUATIONS_PER_SPRINT = 4;
export const TT_PA_TOTAL_SPRINT_3 = 10;
// Pesos fixos oficiais da trilha. Sprints anteriores ao Sprint atual entram
// com o peso integral; no Sprint atual, o peso é conquistado proporcionalmente
// às entregas concluídas (CNHi, práticas, parceiros e avaliações). A sequência
// informada totaliza 101%, por isso o indicador acumulado permanece limitado a
// 100% ao concluir a trilha.
export const SPRINT_WEIGHTS = [0, 34, 16, 15, 14, 14, 8] as const;

export function validatedProgressFor(
  _name: string,
  calculatedProgress: number,
  storedProgress = 0,
) {
  // A regra ponderada oficial prevalece sobre percentuais históricos que
  // haviam sido conferidos manualmente antes da definição dos novos pesos,
  // sem fazer regredir um percentual já concluído ou validado.
  return Math.max(storedProgress, calculatedProgress);
}

export const TOTAL_CNHI_TRAININGS = CNHI_TOTALS_BY_SPRINT.slice(1).reduce<number>((sum, total) => sum + total, 0);
export const TOTAL_PRACTICAL_TRAININGS = PRACTICAL_TOTALS_BY_SPRINT.slice(1).reduce<number>((sum, total) => sum + total, 0);
export const TOTAL_TRAININGS = TOTAL_CNHI_TRAININGS + TOTAL_PRACTICAL_TRAININGS + TT_PA_TOTAL_SPRINT_3;
export const TOTAL_EVALUATIONS = EVALUATIONS_PER_SPRINT * 6;

// O Sprint confirmado nunca deve ser rebaixado por ausência de um documento
// histórico no banco. A documentação da etapa atual apenas libera o avanço.
export function nextSprintFromDocuments(
  confirmedSprint: number,
  evaluationsBySprint: Map<number, number>,
) {
  let sprint = Math.min(6, Math.max(1, confirmedSprint || 1));
  while (sprint < 6 && (evaluationsBySprint.get(sprint) || 0) >= EVALUATIONS_PER_SPRINT) {
    sprint++;
  }
  return sprint;
}

const ttPaCodes = new Set([
  "A03WEB1",
  "A03WEB2",
  "A03WEB3",
  "A03WEB4",
  "A03WEB5",
  "A03WEB6",
  "A03WEB7",
  "A03WEB8",
  "A03WEB9",
  "A03WEB10",
]);

export function isTtPa(training: CompletedTraining) {
  return training.source?.trim().toUpperCase() === "TT PA"
    || ttPaCodes.has(training.training_code.trim().toUpperCase());
}

export function isPractical(training: CompletedTraining) {
  const code = training.training_code.trim().toUpperCase();
  const source = training.source?.trim().toUpperCase() || "";
  return code.includes("PRA")
    || source === "TT AG"
    || source.includes("VALIDAÇÃO DO SUPERVISOR")
    || source.includes("VALIDACAO DO SUPERVISOR");
}

export function isValidCnhiCompletion(training: CompletedTraining) {
  const source = training.source?.trim().toUpperCase() || "";
  return source.startsWith("CNHI ACADEMY") && Boolean(training.completed_at);
}

export function trainingTotalsForSprint(sprint: number) {
  return {
    cnhi: CNHI_TOTALS_BY_SPRINT[sprint] || 0,
    practical: PRACTICAL_TOTALS_BY_SPRINT[sprint] || 0,
    ttPa: sprint === 3 ? TT_PA_TOTAL_SPRINT_3 : 0,
  };
}

export function completedTotalsForSprint(
  completed: CompletedTraining[],
  sprint: number,
) {
  const items = completed.filter((training) => training.sprint === sprint);
  return {
    cnhi: items.filter((training) => !isTtPa(training) && !isPractical(training) && isValidCnhiCompletion(training)).length,
    practical: items.filter((training) => !isTtPa(training) && isPractical(training)).length,
    ttPa: items.filter(isTtPa).length,
  };
}

export function sprintTrainingsComplete(completed: CompletedTraining[], sprint: number) {
  const done = completedTotalsForSprint(completed, sprint);
  const totals = trainingTotalsForSprint(sprint);
  return done.cnhi >= totals.cnhi
    && done.practical >= totals.practical
    && done.ttPa >= totals.ttPa;
}

export function calculateProgress(
  completed: CompletedTraining[],
  completedEvaluations: number,
) {
  let counted = 0;
  let denominator = 0;
  for (let sprint = 1; sprint <= 6; sprint++) {
    const done = completedTotalsForSprint(completed, sprint);
    const totals = trainingTotalsForSprint(sprint);
    counted += Math.min(done.cnhi, totals.cnhi)
      + Math.min(done.practical, totals.practical)
      + Math.min(done.ttPa, totals.ttPa);
    denominator += totals.cnhi + totals.practical + totals.ttPa;
  }
  denominator += TOTAL_EVALUATIONS;
  return Math.round(((counted + Math.min(completedEvaluations, TOTAL_EVALUATIONS)) / denominator) * 100);
}

export function calculateSprintProgress(
  completed: CompletedTraining[],
  completedEvaluations: number,
  sprint: number,
) {
  const done = completedTotalsForSprint(completed, sprint);
  const totals = trainingTotalsForSprint(sprint);
  const numerator = Math.min(done.cnhi, totals.cnhi)
    + Math.min(done.practical, totals.practical)
    + Math.min(done.ttPa, totals.ttPa)
    + Math.min(completedEvaluations, EVALUATIONS_PER_SPRINT);
  const denominator = totals.cnhi + totals.practical + totals.ttPa + EVALUATIONS_PER_SPRINT;
  return denominator ? Math.round((numerator / denominator) * 100) : 0;
}

// O percentual principal representa a evolução acumulada na trilha completa.
// O Sprint atual continua sendo definido separadamente pela documentação.
export function calculateSynchronizedProgress(
  completed: CompletedTraining[],
  evaluationsBySprint: Map<number, number>,
  currentSprint: number,
) {
  const sprint = Math.min(6, Math.max(1, currentSprint || 1));
  let accumulatedProgress = 0;

  for (let previous = 1; previous < sprint; previous++) {
    accumulatedProgress += SPRINT_WEIGHTS[previous];
  }

  const currentCompletion = calculateSprintProgress(
    completed,
    evaluationsBySprint.get(sprint) || 0,
    sprint,
  );
  accumulatedProgress += (SPRINT_WEIGHTS[sprint] * currentCompletion) / 100;

  return Math.min(100, Math.round(accumulatedProgress));
}
