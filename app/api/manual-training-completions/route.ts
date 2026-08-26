import { getD1 } from "../../../db";
import { requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import cnhiCatalogData from "../../data/cnhi-catalog.json";

type Payload = { actorRole?: string; professionalId?: string; trainingCode?: string; completedAt?: string; changedBy?: string };
const catalog = cnhiCatalogData as { sprint: number; name: string; code: string }[];
const behavioralCatalog = [
  { sprint: 1, code: "COMP-S1", name: "Proatividade e vontade de aprender" },
  { sprint: 2, code: "COMP-S2", name: "Gestão de tempo e organização pessoal" },
  { sprint: 3, code: "COMP-S3", name: "Comunicação e relacionamento interpessoal" },
  { sprint: 4, code: "COMP-S4", name: "Atitude de segurança e cultura de prevenção" },
  { sprint: 5, code: "COMP-S5", name: "Cuidado com o cliente" },
  { sprint: 6, code: "COMP-S6", name: "Responsabilidade no ambiente de trabalho" },
];

async function ensureSchema(db: D1Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS training_progress (
      id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, training_code TEXT NOT NULL,
      sprint INTEGER NOT NULL, status TEXT NOT NULL, completed_at TEXT, source TEXT NOT NULL DEFAULT 'CNHi Academy',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(professional_id, training_code))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS academy_imports (
      id TEXT PRIMARY KEY, filename TEXT NOT NULL, imported_by TEXT NOT NULL, total_rows INTEGER NOT NULL DEFAULT 0,
      matched_rows INTEGER NOT NULL DEFAULT 0, changed_rows INTEGER NOT NULL DEFAULT 0, unmatched_rows INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL, summary_json TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, applied_at TEXT)`),
  ]);
}

export async function POST(request: Request) {
  const auth = await requireRole(["Administrador Geral", "Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const payload = await request.json() as Payload;
  if (!payload.professionalId || !payload.trainingCode || !payload.completedAt) {
    return Response.json({ error: "Profissional, treinamento e data de realização são obrigatórios." }, { status: 400 });
  }
  const completedDate = new Date(`${payload.completedAt}T12:00:00.000Z`);
  if (Number.isNaN(completedDate.getTime()) || completedDate > new Date()) {
    return Response.json({ error: "Informe uma data de realização válida, sem usar data futura." }, { status: 400 });
  }
  const behavioral = behavioralCatalog.find((item) => item.code === payload.trainingCode);
  const training = behavioral || catalog.find((item) => item.code === payload.trainingCode);
  if (!training) return Response.json({ error: "Treinamento não encontrado no catálogo oficial." }, { status: 404 });
  if (auth.session.role === "Assistente de RH" && !behavioral) {
    return Response.json({ error: "A Assistente de RH pode validar somente treinamentos comportamentais." }, { status: 403 });
  }

  const db = getD1();
  await ensureSchema(db);
  const professional = await db.prepare("SELECT id, name, sprint, progress FROM professionals WHERE id=? AND active=TRUE")
    .bind(payload.professionalId).first<{ id: string; name: string; sprint: number; progress: number }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  if (training.sprint > professional.sprint) {
    return Response.json({ error: "O treinamento ainda não pertence ao Sprint liberado para este profissional." }, { status: 403 });
  }
  if (behavioral && training.sprint !== professional.sprint) {
    return Response.json({ error: "A validação comportamental deve corresponder ao Sprint atual do profissional." }, { status: 403 });
  }
  if (behavioral) {
    const existingBehavioral = await db.prepare("SELECT completed_at FROM training_progress WHERE professional_id=? AND training_code=? AND status='APROVADO'")
      .bind(professional.id, training.code).first<{ completed_at: string | null }>();
    if (existingBehavioral) {
      return Response.json({ error: "Este treinamento comportamental já foi validado. Uma nova data ficará disponível somente no próximo Sprint.", completedAt: existingBehavioral.completed_at }, { status: 409 });
    }
  }

  const now = new Date().toISOString();
  const changedBy = payload.changedBy?.trim() || auth.session.email || auth.session.role;
  const source = behavioral ? "Treinamento comportamental · Assistente de RH" : "Lançamento manual · Administrador Geral";
  await db.prepare(`INSERT INTO training_progress
    (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
    VALUES (?, ?, ?, ?, 'APROVADO', ?, ?, ?)
    ON CONFLICT(professional_id, training_code) DO UPDATE SET
      sprint=excluded.sprint, status='APROVADO', completed_at=excluded.completed_at,
      source=excluded.source, updated_at=excluded.updated_at`)
    .bind(crypto.randomUUID(), professional.id, training.code, training.sprint, completedDate.toISOString(), source, now).run();

  const completed = await db.prepare("SELECT training_code, sprint, source, completed_at FROM training_progress WHERE professional_id=? AND status='APROVADO'")
    .bind(professional.id).all<{ training_code: string; sprint: number; source: string; completed_at: string | null }>();
  const evaluations = await db.prepare("SELECT sprint, COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND status='OK' GROUP BY sprint")
    .bind(professional.id).all<{ sprint: number; total: number }>();
  const evaluationsBySprint = new Map(evaluations.results.map((item) => [item.sprint, item.total]));
  const progress = validatedProgressFor(
    professional.name,
    calculateSynchronizedProgress(completed.results, evaluationsBySprint, professional.sprint),
    professional.progress,
  );
  await db.prepare("UPDATE professionals SET progress=?, updated_at=? WHERE id=?").bind(progress, now, professional.id).run();

  await db.prepare(`INSERT INTO academy_imports
    (id, filename, imported_by, total_rows, matched_rows, changed_rows, unmatched_rows, status, summary_json, created_at, applied_at)
    VALUES (?, ?, ?, 1, 1, 1, 0, 'manual', ?, ?, ?)`)
    .bind(crypto.randomUUID(), `Lançamento manual · ${training.code}`, changedBy,
      JSON.stringify({ inserted: 0, updated: 1, unchanged: 0, errors: 0, professional: professional.name, training: training.name, completedAt: payload.completedAt }), now, now).run();

  await createNotification({ audience: "admin", title: behavioral ? "Treinamento comportamental adicionado" : "Treinamento concluído manualmente", message: `${training.name} foi validado para ${professional.name}.`, targetModule: "Profissionais", professionalId: String(professional.id), actor: changedBy });
  return Response.json({ ok: true, professional: professional.name, training: training.name, completedAt: completedDate.toISOString(), progress });
}
