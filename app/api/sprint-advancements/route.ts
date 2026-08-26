import { getD1 } from "../../../db";
import { requireRole } from "../../../lib/auth/authorize";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import { createNotification } from "../../lib/notifications";

const HISTORY_START = "2026-08-11T03:00:00.000Z";

export async function GET() {
  const rows = await getD1().prepare(`SELECT sa.*, p.name professional_name, p.unit
    FROM sprint_advancements sa JOIN professionals p ON p.id=sa.professional_id
    WHERE sa.advanced_at >= ? AND sa.snapshot_json IS NOT NULL
    ORDER BY sa.advanced_at DESC LIMIT 200`).bind(HISTORY_START).all();
  return Response.json({ advancements: rows.results });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  const payload = await request.json() as { professionalId?: string; advancedBy?: string };
  if (!payload.professionalId) {
    return Response.json({ error: "Profissional obrigatório." }, { status: 400 });
  }
  const professional = await db.prepare(
    "SELECT id, name, sprint, progress, house FROM professionals WHERE id=? AND active=TRUE"
  ).bind(payload.professionalId).first<{ id: string; name: string; sprint: number; progress: number; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  const evaluation = await db.prepare(
    "SELECT COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND sprint=? AND status='OK'"
  ).bind(professional.id, professional.sprint).first<{ total: number }>();
  if ((evaluation?.total || 0) < 4) {
    return Response.json({ error: "O profissional ainda possui documentos pendentes." }, { status: 409 });
  }
  if (professional.sprint >= 6) {
    return Response.json({ error: "O profissional já está no último Sprint." }, { status: 409 });
  }
  const completed = await db.prepare(
    "SELECT training_code, sprint, source, completed_at FROM training_progress WHERE professional_id=? AND status='APROVADO'"
  ).bind(professional.id).all<{ training_code: string; sprint: number; source: string; completed_at: string | null }>();
  const sprintTrainings = completed.results.filter((item) => item.sprint === professional.sprint);
  const sprintEvaluations = await db.prepare(
    "SELECT evaluation_type, status, updated_at FROM evaluation_progress WHERE professional_id=? AND sprint=? ORDER BY evaluation_type"
  ).bind(professional.id, professional.sprint).all<{ evaluation_type: string; status: string; updated_at: string }>();
  const sprintPracticals = await db.prepare(
    `SELECT training_code, evidence_type, os_number, justification, status, validated_by, validated_at
     FROM practical_validations WHERE professional_id=? AND sprint=? ORDER BY training_code`
  ).bind(professional.id, professional.sprint).all();
  const evaluationRows = await db.prepare(
    "SELECT sprint, COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND status='OK' GROUP BY sprint"
  ).bind(professional.id).all<{ sprint: number; total: number }>();
  const evaluationMap = new Map(evaluationRows.results.map((item) => [item.sprint, item.total]));
  const newSprint = professional.sprint + 1;
  const progress = validatedProgressFor(
    professional.name,
    calculateSynchronizedProgress(completed.results, evaluationMap, newSprint),
    professional.progress,
  );
  const now = new Date().toISOString();
  const advancedBy = payload.advancedBy?.trim() || "Assistente de RH";
  const snapshot = JSON.stringify({
    sprint: professional.sprint,
    capturedAt: now,
    trainings: sprintTrainings,
    evaluations: sprintEvaluations.results,
    practicalValidations: sprintPracticals.results,
    totals: {
      trainingsCompleted: sprintTrainings.length,
      evaluationsCompleted: sprintEvaluations.results.filter((item) => item.status === "OK").length,
      practicalValidations: sprintPracticals.results.length,
    },
  });
  await db.batch([
    db.prepare("UPDATE professionals SET sprint=?, progress=?, status='Aguardando documentação', updated_at=? WHERE id=?")
      .bind(newSprint, progress, now, professional.id),
    db.prepare(`INSERT INTO sprint_advancements
      (id, professional_id, previous_sprint, new_sprint, advanced_by, advanced_at, snapshot_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(crypto.randomUUID(), professional.id, professional.sprint, newSprint, advancedBy, now, snapshot),
  ]);
  await createNotification({ audience: "house", house: professional.house, title: "Próximo Sprint liberado",
    message: `${professional.name} foi liberado para o Sprint ${newSprint}.`, targetModule: "Profissionais", professionalId: professional.id, actor: advancedBy });
  return Response.json({ ok: true, previousSprint: professional.sprint, newSprint, progress, advancedBy, advancedAt: now });
}
