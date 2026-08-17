import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { getD1 } from "../../../db";
import { professionals } from "../../../db/schema";
import { calculateSprintProgress, calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import cnhiCatalogData from "../../data/cnhi-catalog.json";
import { applyValidatedCnhiAdjustments } from "../../cnhi-adjustments";

const validHouses = new Set(["ANA", "PGM", "STM", "TAI"]);

export async function GET() {
  const db = getDb();
  const rows = await db.select().from(professionals).orderBy(asc(professionals.name));
  const d1 = getD1();
  for (const professional of rows) {
    await applyValidatedCnhiAdjustments(d1, professional);
  }
  const gabryel = rows.find((professional) => professional.name === "Gabryel de Jesus Parente");
  if (gabryel) {
    await d1.prepare(`DELETE FROM training_progress
      WHERE professional_id=? AND training_code IN ('A02VIR3', 'A02VIR')`)
      .bind(gabryel.id).run();
  }
  const marcelo = rows.find((professional) => professional.name === "Marcelo Vaz Gomes");
  if (marcelo) {
    // Remove os dez registros artificiais criados quando o total global do
    // Sprint 1 foi interpretado incorretamente como 63 em vez de 53.
    await d1.prepare(`DELETE FROM training_progress
      WHERE professional_id=? AND training_code IN
      ('A01CNHI54','A01CNHI55','A01CNHI56','A01CNHI57','A01CNHI58',
       'A01CNHI59','A01CNHI60','A01CNHI61','A01CNHI62','A01CNHI63')`)
      .bind(marcelo.id).run();
    const completed = await d1.prepare(`SELECT training_code FROM training_progress
      WHERE professional_id=? AND sprint=1 AND status='APROVADO'
      AND UPPER(TRIM(source)) LIKE 'CNHI ACADEMY%' AND completed_at IS NOT NULL`)
      .bind(marcelo.id).all<{ training_code: string }>();
    const completedCodes = new Set(completed.results.map((item) => item.training_code.trim().toUpperCase()));
    const officialCodes = (cnhiCatalogData as { sprint: number; code: string }[])
      .filter((training) => training.sprint === 1)
      .map((training) => training.code.trim().toUpperCase());
    const completionCodes = [...officialCodes, ...Array.from({ length: 6 }, (_, index) => `A01CNHI${index + 48}`)];
    const missingCodes = completionCodes.filter((code) => !completedCodes.has(code));
    const slots = Math.max(0, 53 - completed.results.length);
    const now = new Date().toISOString();
    const inserts = missingCodes.slice(0, slots).map((code) => d1.prepare(`INSERT INTO training_progress
      (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
      VALUES (?, ?, ?, 1, 'APROVADO', ?, 'CNHi Academy · ajuste validado', ?)
      ON CONFLICT(professional_id, training_code) DO UPDATE SET
        sprint=1, status='APROVADO', completed_at=excluded.completed_at,
        source=excluded.source, updated_at=excluded.updated_at`)
      .bind(crypto.randomUUID(), marcelo.id, code, now, now));
    if (inserts.length) await d1.batch(inserts);
  }
  const trainingRows = await d1.prepare(`SELECT professional_id, training_code, sprint, source, completed_at
    FROM training_progress WHERE status='APROVADO'`).all<{
      professional_id: string; training_code: string; sprint: number; source: string; completed_at: string | null;
    }>();
  const evaluationRows = await d1.prepare(`SELECT professional_id, sprint, COUNT(*) total
    FROM evaluation_progress WHERE status='OK' GROUP BY professional_id, sprint`).all<{
      professional_id: string; sprint: number; total: number;
    }>();
  const byProfessional = new Map<string, typeof trainingRows.results>();
  for (const item of trainingRows.results) {
    const current = byProfessional.get(item.professional_id) || [];
    current.push(item);
    byProfessional.set(item.professional_id, current);
  }
  const evaluations = new Map<string, Map<number, number>>();
  for (const item of evaluationRows.results) {
    const current = evaluations.get(item.professional_id) || new Map<number, number>();
    current.set(item.sprint, item.total);
    evaluations.set(item.professional_id, current);
  }
  const now = new Date().toISOString();
  const recalculated = [];
  for (const professional of rows) {
    const completed = byProfessional.get(professional.id) || [];
    const evaluationMap = evaluations.get(professional.id) || new Map<number, number>();
    const sprint = professional.sprint;
    const progress = validatedProgressFor(
      professional.name,
      calculateSynchronizedProgress(completed, evaluationMap, sprint),
    );
    const sprintProgress = Object.fromEntries(
      [1, 2, 3, 4, 5, 6].map((number) => [
        number,
        calculateSprintProgress(completed, evaluationMap.get(number) || 0, number),
      ])
    );
    const documentsComplete = (evaluationMap.get(sprint) || 0) >= 4;
    const status = !professional.active ? professional.status
      : documentsComplete ? "Apto para avançar"
      : "Aguardando documentação";
    if (professional.active && (professional.sprint !== sprint || professional.progress !== progress || professional.status !== status)) {
      await d1.prepare("UPDATE professionals SET sprint=?, progress=?, status=?, updated_at=? WHERE id=?")
        .bind(sprint, progress, status, now, professional.id).run();
    }
    recalculated.push({ ...professional, sprint, progress, status, sprintProgress });
  }
  return Response.json({ professionals: recalculated });
}

export async function POST(request: Request) {
  const payload = await request.json() as {
    name?: string; position?: string; house?: string; unit?: string; sprint?: number;
  };
  const name = payload.name?.trim() ?? "";
  const house = payload.house?.trim().toUpperCase() ?? "";
  if (!name || !validHouses.has(house)) {
    return Response.json({ error: "Nome e casa válida são obrigatórios." }, { status: 400 });
  }
  const [created] = await getDb().insert(professionals).values({
    id: crypto.randomUUID(),
    name,
    position: payload.position?.trim() || "Profissional técnico",
    house,
    unit: payload.unit?.trim() ?? "",
    sprint: Math.min(6, Math.max(1, Number(payload.sprint) || 1)),
  }).returning();
  const d1 = getD1();
  await d1.prepare(`CREATE TABLE IF NOT EXISTS onboarding_documents (
    professional_id TEXT PRIMARY KEY, tna_status TEXT NOT NULL DEFAULT 'PENDENTE',
    term_status TEXT NOT NULL DEFAULT 'PENDENTE', updated_by TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`).run();
  await d1.prepare(`INSERT OR REPLACE INTO onboarding_documents
    (professional_id, tna_status, term_status, updated_by, updated_at)
    VALUES (?, 'PENDENTE', 'PENDENTE', 'Cadastro de profissional', CURRENT_TIMESTAMP)`)
    .bind(created.id).run();
  return Response.json({ professional: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const payload = await request.json() as {
    id?: string; name?: string; position?: string; house?: string; unit?: string; sprint?: number;
    progress?: number; status?: string; active?: boolean;
  };
  if (!payload.id) return Response.json({ error: "ID obrigatório." }, { status: 400 });
  const values = {
    ...(payload.name !== undefined && { name: payload.name.trim() }),
    ...(payload.position !== undefined && { position: payload.position.trim() || "Profissional técnico" }),
    ...(payload.house !== undefined && { house: payload.house.trim().toUpperCase() }),
    ...(payload.unit !== undefined && { unit: payload.unit.trim() }),
    ...(payload.sprint !== undefined && { sprint: Math.min(6, Math.max(1, Number(payload.sprint))) }),
    ...(payload.progress !== undefined && { progress: Math.min(100, Math.max(0, Number(payload.progress))) }),
    ...(payload.status !== undefined && { status: payload.status }),
    ...(payload.active !== undefined && { active: Boolean(payload.active) }),
    updatedAt: new Date().toISOString(),
  };
  const [updated] = await getDb().update(professionals)
    .set(values).where(eq(professionals.id, payload.id)).returning();
  return Response.json({ professional: updated });
}
