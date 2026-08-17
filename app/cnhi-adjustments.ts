import cnhiCatalogData from "./data/cnhi-catalog.json";

type D1DatabaseLike = {
  prepare(query: string): {
    bind(...values: unknown[]): {
      run(): Promise<unknown>;
      all<T>(): Promise<{ results: T[] }>;
    };
  };
  batch(statements: unknown[]): Promise<unknown>;
};

const SPRINT_1_COMPLETION_CODES = [
  ...(cnhiCatalogData as { sprint: number; code: string }[])
    .filter((training) => training.sprint === 1)
    .map((training) => training.code.trim().toUpperCase()),
  ...Array.from({ length: 6 }, (_, index) => `A01CNHI${index + 48}`),
];

const SPRINT_2_COMPLETION_CODES = (cnhiCatalogData as { sprint: number; code: string }[])
  .filter((training) => training.sprint === 2)
  .map((training) => training.code.trim().toUpperCase());

const FULL_SPRINT_1_CNHI_NAMES = new Set([
  "JONAS DOS SANTOS MONTEIRO",
  "WESLLYN PAULO MARQUES RIBEIRO",
]);

async function approveCodes(
  db: D1DatabaseLike,
  professionalId: string,
  sprint: number,
  codes: string[],
) {
  const now = new Date().toISOString();
  const statements = codes.map((code) => db.prepare(`INSERT INTO training_progress
    (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
    VALUES (?, ?, ?, ?, 'APROVADO', ?, 'CNHi Academy · ajuste validado', ?)
    ON CONFLICT(professional_id, training_code) DO UPDATE SET
      sprint=excluded.sprint, status='APROVADO', completed_at=excluded.completed_at,
      source=excluded.source, updated_at=excluded.updated_at`)
    .bind(crypto.randomUUID(), professionalId, code, sprint, now, now));
  for (let index = 0; index < statements.length; index += 80) {
    await db.batch(statements.slice(index, index + 80));
  }
}

export async function applyValidatedCnhiAdjustments(
  db: D1DatabaseLike,
  professional: { id: string; name: string },
) {
  const normalizedName = professional.name.trim().toUpperCase();
  if (FULL_SPRINT_1_CNHI_NAMES.has(normalizedName)) {
    await approveCodes(db, professional.id, 1, SPRINT_1_COMPLETION_CODES);
  }

  if (normalizedName === "JARDEL OLIVEIRA LIMA") {
    await approveCodes(db, professional.id, 4, ["A04VIR2"]);
  }

  if (professional.name === "Kauã Jander Costa Alves") {
    await approveCodes(
      db,
      professional.id,
      2,
      SPRINT_2_COMPLETION_CODES.filter((code) => code !== "A02VIR3"),
    );
    await db.prepare(`DELETE FROM training_progress
      WHERE professional_id=? AND training_code='A02VIR3'`)
      .bind(professional.id).run();
  }
}
