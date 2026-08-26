import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { getD1 } from "../../../db";
import { professionals } from "../../../db/schema";
import { requireAuth, requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";
import { calculateSprintProgress, calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";

const validHouses = new Set(["ANA", "PGM", "STM", "TAI"]);

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;
  const db = getDb();
  const restrictToHouse = ["Supervisor", "Visualizador"].includes(auth.session.role);
  if (restrictToHouse && !auth.session.house) {
    return Response.json({ error: "Usuário sem unidade vinculada." }, { status: 403 });
  }
  const rows = restrictToHouse
    ? await db.select().from(professionals).where(eq(professionals.house, auth.session.house!)).orderBy(asc(professionals.name))
    : await db.select().from(professionals).orderBy(asc(professionals.name));
  const d1 = getD1();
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
  const recalculated = [];
  for (const professional of rows) {
    const completed = byProfessional.get(professional.id) || [];
    const evaluationMap = evaluations.get(professional.id) || new Map<number, number>();
    const sprint = professional.sprint;
    const progress = validatedProgressFor(
      professional.name,
      calculateSynchronizedProgress(completed, evaluationMap, sprint),
      professional.progress,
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
    recalculated.push({ ...professional, sprint, progress, status, sprintProgress });
  }
  return Response.json({ professionals: recalculated });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Administrador Geral"]);
  if (!auth.ok) return auth.response;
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
  await d1.prepare(`INSERT INTO onboarding_documents
    (professional_id, tna_status, term_status, updated_by, updated_at)
    VALUES (?, 'PENDENTE', 'PENDENTE', 'Cadastro de profissional', CURRENT_TIMESTAMP)
    ON CONFLICT(professional_id) DO UPDATE SET
      tna_status='PENDENTE', term_status='PENDENTE',
      updated_by='Cadastro de profissional', updated_at=CURRENT_TIMESTAMP`)
    .bind(created.id).run();
  await createNotification({ audience: "admin", title: "Profissional adicionado", message: `${created.name} foi inserido na unidade ${created.unit || created.house}.`, targetModule: "Profissionais", professionalId: created.id, actor: auth.session.email });
  return Response.json({ professional: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["Administrador Geral"]);
  if (!auth.ok) return auth.response;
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
  if (updated) await createNotification({ audience: "admin", title: payload.active === false ? "Profissional inativado" : "Profissional alterado", message: `${updated.name} teve seus dados atualizados.`, targetModule: "Profissionais", professionalId: updated.id, actor: auth.session.email });
  return Response.json({ professional: updated });
}
