import { getD1 } from "../../../db";
import { requireAuth, requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";

const fields = ["tna_score", "technical_score", "behavioral_score", "practical_score"] as const;
type ScoreField = typeof fields[number];

async function ensureSchema(db: D1Database) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS assessment_sprint_records (
      professional_id TEXT NOT NULL,
      sprint INTEGER NOT NULL,
      tna_score REAL,
      technical_score REAL,
      behavioral_score REAL,
      practical_score REAL,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (professional_id, sprint)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS assessment_sprint_history (
      id TEXT PRIMARY KEY,
      professional_id TEXT NOT NULL,
      sprint INTEGER NOT NULL,
      field_name TEXT NOT NULL,
      previous_value TEXT,
      new_value TEXT,
      changed_by TEXT NOT NULL,
      changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`),
  ]);
}

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const requestedHouse = new URL(request.url).searchParams.get("house")?.toUpperCase() || "ALL";
  const house = ["Supervisor", "Visualizador"].includes(auth.session.role)
    ? auth.session.house || ""
    : requestedHouse;
  if (!["ALL", "ANA", "PGM", "STM", "TAI"].includes(house)) {
    return Response.json({ error: "Casa inválida." }, { status: 400 });
  }
  const where = house === "ALL" ? "" : "WHERE p.house=?";
  const query = `WITH sprints(sprint) AS (VALUES (1),(2),(3),(4),(5),(6)),
    tna AS (
      SELECT professional_id, MAX(tna_score) tna_score
      FROM assessment_sprint_records
      WHERE tna_score IS NOT NULL
      GROUP BY professional_id
    )
    SELECT p.id professional_id, p.name professional_name, p.house, p.unit, s.sprint,
    CASE WHEN s.sprint=1 THEN tna.tna_score ELSE NULL END tna_score,
    a.technical_score, a.behavioral_score, a.practical_score, a.updated_by, a.updated_at
    FROM professionals p CROSS JOIN sprints s
    LEFT JOIN assessment_sprint_records a ON a.professional_id=p.id AND a.sprint=s.sprint
    LEFT JOIN tna ON tna.professional_id=p.id
    ${where} AND p.active=TRUE ORDER BY p.house, p.name, s.sprint`.replace("WHERE p.house=? AND", "WHERE p.house=? AND");
  const records = house === "ALL"
    ? await db.prepare(query.replace(" AND p.active=TRUE", " WHERE p.active=TRUE")).all()
    : await db.prepare(query).bind(house).all();
  const historyQuery = `SELECT h.* FROM assessment_sprint_history h
    JOIN professionals p ON p.id=h.professional_id
    ${house === "ALL" ? "" : "WHERE p.house=?"}
    ORDER BY h.changed_at DESC LIMIT 200`;
  const history = house === "ALL"
    ? await db.prepare(historyQuery).all()
    : await db.prepare(historyQuery).bind(house).all();
  return Response.json({ records: records.results, history: history.results });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const payload = await request.json() as {
    professionalId?: string;
    sprint?: number;
    scores?: Partial<Record<ScoreField, number | null>>;
    changedBy?: string;
    actorRole?: string;
  };
  if (!payload.professionalId || !payload.scores || !payload.sprint || payload.sprint < 1 || payload.sprint > 6) {
    return Response.json({ error: "Profissional, Sprint e notas são obrigatórios." }, { status: 400 });
  }
  if (payload.sprint !== 1 && "tna_score" in payload.scores) {
    return Response.json({ error: "A TNA é registrada uma única vez para todo o programa." }, { status: 400 });
  }
  const professional = await db.prepare("SELECT id, name FROM professionals WHERE id=? AND active=TRUE")
    .bind(payload.professionalId).first<{ id: string; name: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  const current = await db.prepare("SELECT * FROM assessment_sprint_records WHERE professional_id=? AND sprint=?")
    .bind(payload.professionalId, payload.sprint).first<Record<string, number | null>>();
  const changedBy = payload.changedBy?.trim() || "Assistente de RH";
  const now = new Date().toISOString();
  const next: Record<ScoreField, number | null> = {
    tna_score: current?.tna_score ?? null,
    technical_score: current?.technical_score ?? null,
    behavioral_score: current?.behavioral_score ?? null,
    practical_score: current?.practical_score ?? null,
  };
  const changes: Array<{ field: ScoreField; previous: number | null; value: number | null }> = [];
  for (const field of fields) {
    if (!(field in payload.scores)) continue;
    const raw = payload.scores[field];
    const value = raw === null || raw === undefined || raw === ("" as unknown) ? null : Number(raw);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100)) {
      return Response.json({ error: "As notas percentuais devem ficar entre 0% e 100%." }, { status: 400 });
    }
    const previous = current?.[field] ?? null;
    next[field] = value;
    if (previous !== value) changes.push({ field, previous, value });
  }
  await db.prepare(`INSERT INTO assessment_sprint_records
    (professional_id, sprint, tna_score, technical_score, behavioral_score, practical_score, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(professional_id, sprint) DO UPDATE SET
      tna_score=excluded.tna_score, technical_score=excluded.technical_score,
      behavioral_score=excluded.behavioral_score, practical_score=excluded.practical_score,
      updated_by=excluded.updated_by, updated_at=excluded.updated_at`)
    .bind(payload.professionalId, payload.sprint, next.tna_score, next.technical_score, next.behavioral_score,
      next.practical_score, changedBy, now).run();
  for (const change of changes) {
    await db.prepare(`INSERT INTO assessment_sprint_history
      (id, professional_id, sprint, field_name, previous_value, new_value, changed_by, changed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(crypto.randomUUID(), payload.professionalId, payload.sprint, change.field,
        change.previous === null ? null : String(change.previous),
        change.value === null ? null : String(change.value), changedBy, now).run();
  }
  if (changes.length) await createNotification({ audience: "admin", title: "Notas de avaliação alteradas", message: `${professional.name} recebeu ${changes.length} atualização(ões) de nota no Sprint ${payload.sprint}.`, targetModule: "Profissionais", professionalId: payload.professionalId, actor: changedBy });
  return Response.json({ ok: true, changes: changes.length, updatedAt: now });
}
