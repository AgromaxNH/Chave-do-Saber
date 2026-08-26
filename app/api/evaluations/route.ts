import { getD1 } from "../../../db";
import { requireRole } from "../../../lib/auth/authorize";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import { createNotification } from "../../lib/notifications";

const validTypes = new Set(["technical", "behavioral", "practical", "one_to_one"]);

export async function POST(request: Request) {
  const auth = await requireRole(["Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  const payload = await request.json() as {
    professionalId?: string;
    sprint?: number;
    evaluationType?: string;
    validatedBy?: string;
  };
  if (!payload.professionalId || !payload.sprint || !payload.evaluationType || !validTypes.has(payload.evaluationType)) {
    return Response.json({ error: "Profissional, sprint e avaliação são obrigatórios." }, { status: 400 });
  }
  const professional = await db.prepare("SELECT id, name, sprint, progress, house FROM professionals WHERE id=? AND active=TRUE")
    .bind(payload.professionalId).first<{ id: string; name: string; sprint: number; progress: number; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });

  const now = new Date().toISOString();
  await db.prepare(`INSERT INTO evaluation_progress
    (id, professional_id, sprint, evaluation_type, status, updated_at)
    VALUES (?, ?, ?, ?, 'OK', ?)
    ON CONFLICT(professional_id, sprint, evaluation_type)
    DO UPDATE SET status='OK', updated_at=excluded.updated_at`)
    .bind(crypto.randomUUID(), professional.id, payload.sprint, payload.evaluationType, now).run();

  const completedTrainings = await db.prepare(
    "SELECT training_code, sprint, source, completed_at FROM training_progress WHERE professional_id=? AND status='APROVADO'"
  ).bind(professional.id).all<{ training_code: string; sprint: number; source: string; completed_at: string | null }>();
  const evaluationBySprint = await db.prepare(
    "SELECT sprint, COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND status='OK' GROUP BY sprint"
  ).bind(professional.id).all<{ sprint: number; total: number }>();
  const evaluationsBySprint = new Map(evaluationBySprint.results.map((item) => [item.sprint, item.total]));
  const sprint = professional.sprint;
  const progress = validatedProgressFor(
    professional.name,
    calculateSynchronizedProgress(completedTrainings.results, evaluationsBySprint, sprint),
    professional.progress,
  );
  const currentEvaluationsComplete = (evaluationsBySprint.get(sprint) || 0) >= 4;
  const status = currentEvaluationsComplete ? "Apto para avançar" : "Aguardando documentação";
  await db.prepare("UPDATE professionals SET sprint=?, progress=?, status=?, updated_at=? WHERE id=?")
    .bind(sprint, progress, status, now, professional.id).run();

  const validatedBy = payload.validatedBy || "Assistente de RH";
  await createNotification({ audience: "house", house: professional.house, title: "Recebimento confirmado",
    message: `${validatedBy} confirmou uma avaliação de ${professional.name} no Sprint ${payload.sprint}.`, targetModule: "Profissionais", professionalId: professional.id, actor: validatedBy });

  return Response.json({ ok: true, progress, sprint, validatedBy });
}
