import * as XLSX from "xlsx";
import { getD1 } from "../../../db";
import { requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";
import { calculateSynchronizedProgress, validatedProgressFor } from "../../progress-rules";
import cnhiCatalogData from "../../data/cnhi-catalog.json";

type ImportRow = {
  professionalId: string;
  professionalName: string;
  position?: string;
  trainingCode: string;
  trainingName: string;
  sprint: number;
  status: string;
  completedAt: string | null;
  changeType?: "inserted" | "updated" | "unchanged";
  previousStatus?: string | null;
  previousCompletedAt?: string | null;
};

const trainings = cnhiCatalogData as { sprint: number; name: string; code: string }[];

function normalize(value: unknown) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ").replace(/[^A-Za-z0-9]+/g, " ").trim().toUpperCase();
}

function identityKey(value: unknown) {
  const ignoredParticles = new Set(["DA", "DAS", "DE", "DO", "DOS", "E"]);
  return normalize(value).split(" ").filter((part) => part && !ignoredParticles.has(part)).join(" ");
}

function statusFrom(value: unknown) {
  if (value instanceof Date) return { status: "APROVADO", completedAt: value.toISOString() };
  if (typeof value === "number" && value > 1000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) return { status: "APROVADO", completedAt: new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d)).toISOString() };
  }
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const normalized = normalize(raw);
  const completed = /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(raw);
  let completedAt: string | null = null;
  if (completed) {
    const [d, m, y] = raw.split(/[/-]/).map(Number);
    completedAt = new Date(Date.UTC(y < 100 ? 2000 + y : y, m - 1, d)).toISOString();
  }
  return { status: completed ? "APROVADO" : normalized, completedAt };
}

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
    db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS training_progress_professional_code_unique ON training_progress (professional_id, training_code)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_progress (
      id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, sprint INTEGER NOT NULL,
      evaluation_type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'PENDENTE',
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(professional_id, sprint, evaluation_type))`),
  ]);
}

export async function GET() {
  const auth = await requireRole(["Administrador Geral", "Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const history = await db.prepare("SELECT * FROM academy_imports ORDER BY created_at DESC LIMIT 20").all();
  return Response.json({
    history: history.results.map((item) => {
      let summary: Record<string, unknown> = {};
      try { summary = JSON.parse(String(item.summary_json || "{}")); } catch { summary = {}; }
      return {
        ...item,
        inserted_rows: Number(summary.inserted || 0),
        updated_rows: Number(summary.updated || 0),
        unchanged_rows: Number(summary.unchanged || 0),
        error_rows: Number(summary.errors || item.unmatched_rows || 0),
        details: Array.isArray(summary.details) ? summary.details : [],
        document_details: Array.isArray(summary.documentDetails) ? summary.documentDetails : [],
        sprint_changes: Array.isArray(summary.sprintChanges) ? summary.sprintChanges : [],
        unmatched_names: Array.isArray(summary.unmatchedNames) ? summary.unmatchedNames : [],
      };
    }),
  });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "Selecione uma planilha." }, { status: 400 });
    if (file.size > 15 * 1024 * 1024) return Response.json({ error: "A planilha deve ter no máximo 15 MB." }, { status: 400 });

    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    let matrix: unknown[][] | null = null;
    let headerIndex = -1;
    let sheetName = "";
    for (const name of workbook.SheetNames) {
      const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: null });
      const index = rows.findIndex((row) => row.some((cell) => normalize(cell) === "NOME"));
      if (index >= 0 && rows[index].filter((cell) => trainings.some((t) => normalize(t.name) === normalize(cell))).length >= 3) {
        matrix = rows; headerIndex = index; sheetName = name; break;
      }
    }
    if (!matrix) return Response.json({ error: "Não encontrei a aba de acompanhamento da CNHi Academy. Use a exportação com a coluna NOME e os treinamentos." }, { status: 422 });

    const professionalResult = await db.prepare("SELECT id, name, active FROM professionals").all<{ id: string; name: string; active: boolean }>();
    const professionalMap = new Map(professionalResult.results.map((p) => [normalize(p.name), p]));
    const identityCandidates = new Map<string, typeof professionalResult.results>();
    for (const professional of professionalResult.results) {
      const key = identityKey(professional.name);
      identityCandidates.set(key, [...(identityCandidates.get(key) || []), professional]);
    }
    const progressResult = await db.prepare("SELECT professional_id, training_code, status, completed_at FROM training_progress").all<{ professional_id: string; training_code: string; status: string; completed_at: string | null }>();
    const existing = new Map(progressResult.results.map((p) => [`${p.professional_id}|${p.training_code}`, p]));
    const headers = matrix[headerIndex];
    const nameColumn = headers.findIndex((cell) => normalize(cell) === "NOME");
    const positionColumn = headers.findIndex((cell) => normalize(cell).includes("FUNCAO"));
    const trainingColumns = headers.map((cell, index) => {
      const training = trainings.find((item) => normalize(item.name) === normalize(cell));
      return training ? { index, training } : null;
    }).filter(Boolean) as { index: number; training: typeof trainings[number] }[];

    const rows: ImportRow[] = [];
    const unmatched = new Set<string>();
    let peopleFound = 0;
    for (const sourceRow of matrix.slice(headerIndex + 1)) {
      const rawName = String(sourceRow[nameColumn] ?? "").trim();
      if (!rawName) continue;
      peopleFound++;
      const exactProfessional = professionalMap.get(normalize(rawName));
      const compatibleProfessionals = identityCandidates.get(identityKey(rawName)) || [];
      const professional = exactProfessional || (compatibleProfessionals.length === 1 ? compatibleProfessionals[0] : undefined);
      if (!professional) { unmatched.add(rawName); continue; }
      for (const column of trainingColumns) {
        const parsed = statusFrom(sourceRow[column.index]);
        if (!parsed?.completedAt) continue;
        const previous = existing.get(`${professional.id}|${column.training.code}`);
        const sameDate = (previous?.completed_at || "").slice(0, 10) === (parsed.completedAt || "").slice(0, 10);
        const changeType: ImportRow["changeType"] = !previous
          ? "inserted"
          : previous.status !== parsed.status || !sameDate ? "updated" : "unchanged";
        rows.push({
          professionalId: professional.id, professionalName: professional.name,
          position: positionColumn >= 0 ? String(sourceRow[positionColumn] ?? "").split("\n")[0].trim() : undefined,
          trainingCode: column.training.code, trainingName: column.training.name,
          sprint: column.training.sprint, status: parsed.status, completedAt: parsed.completedAt,
          changeType,
          previousStatus: previous?.status || null,
          previousCompletedAt: previous?.completed_at || null,
        });
      }
    }
    const insertedRows = rows.filter((row) => row.changeType === "inserted").length;
    const updatedRows = rows.filter((row) => row.changeType === "updated").length;
    const unchangedRows = rows.filter((row) => row.changeType === "unchanged").length;
    const changedRows = insertedRows + updatedRows;
    const approvedRows = rows.filter((row) => row.status === "APROVADO").length;
    return Response.json({
      preview: { filename: file.name, sheetName, peopleFound, matchedPeople: new Set(rows.map((r) => r.professionalId)).size, records: rows.length, changedRows, insertedRows, updatedRows, unchangedRows, errorRows: unmatched.size, approvedRows, unmatched: [...unmatched] },
      rows,
    });
  }

  const payload = await request.json() as { filename?: string; importedBy?: string; rows?: ImportRow[]; unmatched?: string[] };
  const rows = Array.isArray(payload.rows) ? payload.rows : [];
  if (!payload.filename || !rows.length) return Response.json({ error: "Valide a planilha antes de confirmar." }, { status: 400 });
  const importId = crypto.randomUUID();
  const now = new Date().toISOString();
  const affected = [...new Set(rows.map((row) => row.professionalId))];
  const insertedRows = rows.filter((row) => row.changeType === "inserted").length;
  const updatedRows = rows.filter((row) => row.changeType === "updated").length;
  const unchangedRows = rows.filter((row) => row.changeType === "unchanged").length;
  const documentDetails: Array<Record<string, unknown>> = [];
  const sprintChanges: Array<Record<string, unknown>> = [];
  for (let index = 0; index < affected.length; index += 80) {
    const batch = affected.slice(index, index + 80).map((professionalId) =>
      db.prepare("DELETE FROM training_progress WHERE professional_id=? AND UPPER(TRIM(source))='CNHI ACADEMY'")
        .bind(professionalId)
    );
    await db.batch(batch);
  }
  const protectedCnhiPending = (row: ImportRow) =>
    (row.professionalId === "seed-prof-23" && ["A02VIR3", "A02VIR"].includes(row.trainingCode))
    || (row.professionalId === "seed-prof-14" && row.trainingCode === "A02VIR3");
  const importableRows = rows.filter((row) => !protectedCnhiPending(row));
  const statements = importableRows.map((row) => db.prepare(`INSERT INTO training_progress
    (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'CNHi Academy', ?)
    ON CONFLICT(professional_id, training_code) DO UPDATE SET status=excluded.status, completed_at=excluded.completed_at, sprint=excluded.sprint, updated_at=excluded.updated_at`)
    .bind(crypto.randomUUID(), row.professionalId, row.trainingCode, row.sprint, row.status, row.completedAt, now));
  for (let index = 0; index < statements.length; index += 80) await db.batch(statements.slice(index, index + 80));
  await db.prepare("DELETE FROM training_progress WHERE professional_id='seed-prof-23' AND training_code IN ('A02VIR3', 'A02VIR')").run();
  await db.prepare("DELETE FROM training_progress WHERE professional_id='seed-prof-14' AND training_code='A02VIR3'").run();

  for (const professionalId of affected) {
    const professional = await db.prepare("SELECT name, sprint, progress FROM professionals WHERE id=?")
      .bind(professionalId).first<{ name: string; sprint: number; progress: number }>();
    if (!professional) continue;
    const completed = await db.prepare("SELECT training_code, sprint, source, completed_at FROM training_progress WHERE professional_id=? AND status='APROVADO'").bind(professionalId).all<{ training_code: string; sprint: number; source: string; completed_at: string | null }>();
    const evaluationResult = await db.prepare("SELECT sprint, COUNT(*) total FROM evaluation_progress WHERE professional_id=? AND status='OK' GROUP BY sprint")
      .bind(professionalId).all<{ sprint: number; total: number }>();
    const evaluationsBySprint = new Map(evaluationResult.results.map((item) => [item.sprint, item.total]));
    const sprint = professional.sprint;

    const progress = validatedProgressFor(
      professional.name,
      calculateSynchronizedProgress(completed.results, evaluationsBySprint, sprint),
      professional.progress,
    );
    const currentEvaluationsComplete = (evaluationsBySprint.get(sprint) || 0) >= 4;
    const status = currentEvaluationsComplete ? "Apto para avançar" : "Aguardando documentação";
    const importedPosition = rows.find((row) => row.professionalId === professionalId)?.position;
    await db.prepare("UPDATE professionals SET sprint=?, progress=?, status=?, position=COALESCE(NULLIF(?, ''), position), updated_at=? WHERE id=?")
      .bind(sprint, progress, status, importedPosition || "", now, professionalId).run();
    if (sprint !== professional.sprint) sprintChanges.push({ professionalName: professional.name, previousSprint: professional.sprint, newSprint: sprint });
  }
  await db.prepare(`INSERT INTO academy_imports
    (id, filename, imported_by, total_rows, matched_rows, changed_rows, unmatched_rows, status, summary_json, created_at, applied_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'applied', ?, ?, ?)`)
    .bind(importId, payload.filename, payload.importedBy || "Administrador Geral", rows.length,
      affected.length, insertedRows + updatedRows, payload.unmatched?.length || 0,
      JSON.stringify({
        approved: rows.filter((r) => r.status === "APROVADO").length,
        inserted: insertedRows, updated: updatedRows, unchanged: unchangedRows,
        errors: payload.unmatched?.length || 0,
        details: rows.filter((row) => row.changeType === "inserted" || row.changeType === "updated").map((row) => ({
          changeType: row.changeType,
          professionalName: row.professionalName,
          trainingCode: row.trainingCode,
          trainingName: row.trainingName,
          sprint: row.sprint,
          previousStatus: row.previousStatus || null,
          previousCompletedAt: row.previousCompletedAt || null,
          newStatus: row.status,
          newCompletedAt: row.completedAt,
        })),
        documentDetails,
        sprintChanges,
        unmatchedNames: payload.unmatched || [],
      }), now, now).run();
  await createNotification({ audience: "admin", title: "Base CNHi atualizada", message: `${payload.filename}: ${insertedRows} inserido(s), ${updatedRows} alterado(s), ${unchangedRows} mantido(s) e ${payload.unmatched?.length || 0} erro(s).`, targetModule: "Histórico de importações", actor: payload.importedBy || auth.session.email });
  return Response.json({ ok: true, importId, affectedProfessionals: affected.length, records: rows.length, summary: { inserted: insertedRows, updated: updatedRows, unchanged: unchangedRows, errors: payload.unmatched?.length || 0 } });
}
