import { getD1 } from "../../../db";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import { applyValidatedCnhiAdjustments } from "../../cnhi-adjustments";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const house = url.searchParams.get("house");
  if (!id) return Response.json({ error: "Profissional não informado." }, { status: 400 });

  const db = getD1();
  const professional = await db.prepare(`SELECT id, name, position, house, unit, sprint, progress, status, active, created_at, updated_at
    FROM professionals WHERE id=?`).bind(id).first<{
      id: string; name: string; position: string; house: string; unit: string;
      sprint: number; progress: number; status: string; active: number;
      created_at: string; updated_at: string;
    }>();
  if (!professional) return Response.json({ error: "Profissional não encontrado." }, { status: 404 });
  if (house && house !== "ALL" && professional.house !== house) {
    return Response.json({ error: "Este profissional pertence a outra unidade." }, { status: 403 });
  }

  if (professional.name === "Gabryel de Jesus Parente") {
    await db.prepare(`DELETE FROM training_progress
      WHERE professional_id=? AND training_code IN ('A02VIR3', 'A02VIR')`)
      .bind(professional.id).run();
  }

  await applyValidatedCnhiAdjustments(db, professional);

  const progress = await db.prepare(`SELECT training_code, sprint, status, completed_at, source, updated_at
    FROM training_progress WHERE professional_id=? ORDER BY sprint, completed_at DESC, training_code`)
    .bind(id).all();
  await db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_files (
    id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, sprint INTEGER NOT NULL,
    evaluation_type TEXT NOT NULL, object_key TEXT NOT NULL, filename TEXT NOT NULL,
    content_type TEXT NOT NULL, size_bytes INTEGER NOT NULL, uploaded_by TEXT NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(professional_id, sprint, evaluation_type))`).run();
  const evaluations = await db.prepare(`SELECT e.sprint, e.evaluation_type, e.status, e.updated_at,
    f.filename, f.size_bytes, f.uploaded_by, f.uploaded_at
    FROM evaluation_progress e LEFT JOIN evaluation_files f
      ON f.professional_id=e.professional_id AND f.sprint=e.sprint AND f.evaluation_type=e.evaluation_type
    WHERE e.professional_id=? ORDER BY e.sprint, e.evaluation_type`)
    .bind(id).all();
  const evaluationCounts = new Map<number, number>();
  for (const item of evaluations.results as { sprint: number; status: string }[]) {
    if (item.status === "OK") evaluationCounts.set(item.sprint, (evaluationCounts.get(item.sprint) || 0) + 1);
  }
  const resolvedSprint = professional.sprint;
  const resolvedProgress = validatedProgressFor(
    professional.name,
    calculateSynchronizedProgress(
      progress.results as { training_code: string; sprint: number; source?: string | null; completed_at?: string | null }[],
      evaluationCounts,
      resolvedSprint,
    ),
  );
  const practicalValidations = await db.prepare(`SELECT training_code, sprint, evidence_type, os_number, justification, status, validated_by, validated_at
    FROM practical_validations WHERE professional_id=? ORDER BY sprint, training_code`).bind(id).all();
  const sprintHistoryRows = await db.prepare(`SELECT id, previous_sprint, new_sprint, advanced_by, advanced_at, snapshot_json
    FROM sprint_advancements
    WHERE professional_id=? AND advanced_at >= '2026-08-11T03:00:00.000Z' AND snapshot_json IS NOT NULL
    ORDER BY advanced_at DESC`).bind(id).all<{
      id: string; previous_sprint: number; new_sprint: number; advanced_by: string;
      advanced_at: string; snapshot_json: string;
    }>();
  const sprintHistory = sprintHistoryRows.results.map((item) => {
    try { return { ...item, snapshot: JSON.parse(item.snapshot_json) }; }
    catch { return { ...item, snapshot: null }; }
  }).filter((item) => item.snapshot);
  return Response.json({
    professional: { ...professional, sprint: resolvedSprint, progress: resolvedProgress },
    progress: progress.results,
    evaluations: evaluations.results,
    practicalValidations: practicalValidations.results,
    sprintHistory,
  });
}
