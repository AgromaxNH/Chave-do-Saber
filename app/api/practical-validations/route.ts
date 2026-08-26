import { getD1 } from "../../../db";
import { requireRole } from "../../../lib/auth/authorize";
import trainingsData from "../../data/trainings.json";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import { createNotification } from "../../lib/notifications";

const trainings = trainingsData as { sprint: number; name: string; code: string; type: string }[];
const partnerTrainings = trainings
  .filter((training) => training.sprint === 3 && /^A03WEB\d+$/.test(training.code))
  .map((training) => ({ ...training, type: "Parceiro" }));
const validatableTrainings = [...trainings.filter((item) => item.type === "Prático"), ...partnerTrainings];

async function ensureSchema(db: D1Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS practical_validations (
      id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, training_code TEXT NOT NULL, sprint INTEGER NOT NULL,
      evidence_type TEXT NOT NULL, os_number TEXT, justification TEXT, status TEXT NOT NULL DEFAULT 'VALIDADO',
      validated_by TEXT NOT NULL, validated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(professional_id, training_code))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS training_progress (
      id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, training_code TEXT NOT NULL, sprint INTEGER NOT NULL,
      status TEXT NOT NULL, completed_at TEXT, source TEXT NOT NULL DEFAULT 'CNHi Academy',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(professional_id, training_code))`),
  ]);
}

export async function GET(request: Request) {
  const db = getD1();
  await ensureSchema(db);
  const house = new URL(request.url).searchParams.get("house");
  const where = house && house !== "ALL" ? "WHERE p.house=? AND p.active=TRUE" : "WHERE p.active=TRUE";
  const statement = db.prepare(`SELECT v.*, p.name professional_name, p.house, p.unit
    FROM practical_validations v JOIN professionals p ON p.id=v.professional_id
    ${where} ORDER BY v.validated_at DESC`);
  const rows = house && house !== "ALL" ? await statement.bind(house).all() : await statement.all();
  return Response.json({ validations: rows.results });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Supervisor"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const payload = await request.json() as {
    professionalId?: string; trainingCode?: string; house?: string; evidenceType?: "OS" | "NAO_SE_APLICA";
    osNumber?: string; justification?: string; validatedBy?: string;
  };
  const professional = payload.professionalId
    ? await db.prepare("SELECT id, name, house, sprint, progress FROM professionals WHERE id=? AND active=TRUE").bind(payload.professionalId).first<{ id: string; name: string; house: string; sprint: number; progress: number }>()
    : null;
  const training = validatableTrainings.find((item) => item.code === payload.trainingCode);
  if (!professional || !training) return Response.json({ error: "Profissional ou treinamento de validação inválido." }, { status: 400 });
  if (!auth.session.house || professional.house !== auth.session.house) {
    return Response.json({ error: "Este profissional pertence a outra unidade." }, { status: 403 });
  }
  if (training.type === "Parceiro" && professional.sprint !== 3) {
    return Response.json({ error: "Treinamentos parceiros estão disponíveis somente no Sprint 3." }, { status: 403 });
  }
  if (training.sprint !== professional.sprint) {
    return Response.json({ error: "Este treinamento não pertence ao Sprint atual do profissional." }, { status: 403 });
  }
  if (payload.house && payload.house !== "ALL" && professional.house !== payload.house) {
    return Response.json({ error: "Este profissional pertence a outra casa." }, { status: 403 });
  }
  if (payload.evidenceType === "OS" && !payload.osNumber?.trim()) {
    return Response.json({ error: "Informe o número da OS." }, { status: 400 });
  }
  if (payload.evidenceType === "NAO_SE_APLICA" && !payload.justification?.trim()) {
    return Response.json({ error: "A justificativa é obrigatória quando não se aplica." }, { status: 400 });
  }
  if (!payload.evidenceType) return Response.json({ error: "Selecione o tipo de comprovação." }, { status: 400 });

  const now = new Date().toISOString();
  const existing = await db.prepare("SELECT id FROM practical_validations WHERE professional_id=? AND training_code=?")
    .bind(professional.id, training.code).first<{ id: string }>();
  const validatedBy = payload.validatedBy || `Supervisor ${professional.house}`;
  await db.batch([
    db.prepare(`INSERT INTO practical_validations
      (id, professional_id, training_code, sprint, evidence_type, os_number, justification, status, validated_by, validated_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'VALIDADO', ?, ?, ?)
      ON CONFLICT(professional_id, training_code) DO UPDATE SET evidence_type=excluded.evidence_type,
      os_number=excluded.os_number, justification=excluded.justification, status='VALIDADO',
      validated_by=excluded.validated_by, validated_at=excluded.validated_at, updated_at=excluded.updated_at`)
      .bind(crypto.randomUUID(), professional.id, training.code, training.sprint, payload.evidenceType,
        payload.evidenceType === "OS" ? payload.osNumber?.trim() : null,
        payload.evidenceType === "NAO_SE_APLICA" ? payload.justification?.trim() : null,
        validatedBy, now, now),
    db.prepare(`INSERT INTO training_progress
      (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
      VALUES (?, ?, ?, ?, 'APROVADO', ?, ?, ?)
      ON CONFLICT(professional_id, training_code) DO UPDATE SET status='APROVADO',
      completed_at=excluded.completed_at, source=excluded.source, updated_at=excluded.updated_at`)
      .bind(crypto.randomUUID(), professional.id, training.code, training.sprint, now,
        training.type === "Parceiro" ? "Validação do supervisor · Parceiro" : "Validação do supervisor", now),
  ]);

  const completed = await db.prepare("SELECT training_code, sprint, source, completed_at FROM training_progress WHERE professional_id=? AND status='APROVADO'")
    .bind(professional.id).all<{ training_code: string; sprint: number; source: string; completed_at: string | null }>();
  const evaluations = await db.prepare("SELECT sprint, COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND status='OK' GROUP BY sprint")
    .bind(professional.id).all<{ sprint: number; total: number }>();
  const evaluationsBySprint = new Map(evaluations.results.map((item) => [item.sprint, item.total]));
  const currentSprint = professional.sprint;
  const progress = validatedProgressFor(
    professional.name,
    calculateSynchronizedProgress(completed.results, evaluationsBySprint, currentSprint),
    professional.progress,
  );
  const evaluationsComplete = (evaluationsBySprint.get(currentSprint) || 0) >= 4;
  const status = evaluationsComplete ? "Apto para avançar" : "Aguardando documentação";
  await db.prepare("UPDATE professionals SET sprint=?, progress=?, status=?, updated_at=? WHERE id=?")
    .bind(currentSprint, progress, status, now, professional.id).run();

  await createNotification({
    audience: "rh",
    title: existing ? "Validação prática alterada" : "Nova validação prática",
    message: `${validatedBy} ${existing ? "alterou" : "validou"} ${training.name} para ${professional.name} no Sprint ${training.sprint}.`,
    targetModule: "Profissionais",
    professionalId: professional.id,
    actor: validatedBy,
  });

  return Response.json({ ok: true, message: training.type === "Parceiro" ? "Treinamento parceiro validado com sucesso." : "Treinamento prático validado com sucesso." });
}
