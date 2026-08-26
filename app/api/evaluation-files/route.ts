import { getD1, getR2 } from "../../../db";
import { requireAuth, requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";

const validTypes = new Set(["technical", "behavioral", "practical", "one_to_one"]);
const validMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const maxSize = 10 * 1024 * 1024;

async function ensureSchema(db: D1Database) {
  await db.batch([db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_files (
    id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, sprint INTEGER NOT NULL,
    evaluation_type TEXT NOT NULL, object_key TEXT NOT NULL, filename TEXT NOT NULL,
    content_type TEXT NOT NULL, size_bytes INTEGER NOT NULL, uploaded_by TEXT NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(professional_id, sprint, evaluation_type))`), db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_replacement_requests (
    professional_id TEXT NOT NULL, sprint INTEGER NOT NULL, evaluation_type TEXT NOT NULL,
    status TEXT NOT NULL, requested_by TEXT NOT NULL, requested_at TEXT NOT NULL,
    approved_by TEXT, approved_at TEXT, completed_at TEXT,
    PRIMARY KEY(professional_id, sprint, evaluation_type))`), db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_file_history (
    id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, sprint INTEGER NOT NULL, evaluation_type TEXT NOT NULL,
    object_key TEXT NOT NULL, filename TEXT NOT NULL, content_type TEXT NOT NULL, size_bytes INTEGER NOT NULL,
    uploaded_by TEXT NOT NULL, uploaded_at TEXT NOT NULL, replaced_at TEXT NOT NULL)`)]);
}

export async function POST(request: Request) {
  const auth = await requireRole(["Supervisor"]);
  if (!auth.ok) return auth.response;
  const db = getD1(), bucket = getR2();
  await ensureSchema(db);
  const form = await request.formData();
  const professionalId = String(form.get("professionalId") || "");
  const sprint = Number(form.get("sprint"));
  const evaluationType = String(form.get("evaluationType") || "");
  const uploadedBy = String(form.get("uploadedBy") || "Supervisor de Serviços");
  const file = form.get("file");
  if (!professionalId || !Number.isInteger(sprint) || sprint < 1 || sprint > 6 || !validTypes.has(evaluationType) || !(file instanceof File))
    return Response.json({ error: "Profissional, Sprint, tipo de avaliação e arquivo são obrigatórios." }, { status: 400 });
  if (!validMimeTypes.has(file.type)) return Response.json({ error: "Envie a prova em PDF, JPG ou PNG." }, { status: 415 });
  if (file.size > maxSize) return Response.json({ error: "O arquivo deve ter no máximo 10 MB." }, { status: 413 });
  const professional = await db.prepare("SELECT id, name, house FROM professionals WHERE id=? AND active=TRUE").bind(professionalId).first<{ id: string; name: string; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  if (!auth.session.house || professional.house !== auth.session.house) {
    return Response.json({ error: "Este profissional pertence a outra unidade." }, { status: 403 });
  }
  const existing = await db.prepare("SELECT * FROM evaluation_files WHERE professional_id=? AND sprint=? AND evaluation_type=?")
    .bind(professionalId, sprint, evaluationType).first<Record<string, string | number>>();
  if (existing) {
    const request = await db.prepare("SELECT status FROM evaluation_replacement_requests WHERE professional_id=? AND sprint=? AND evaluation_type=?")
      .bind(professionalId, sprint, evaluationType).first<{ status: string }>();
    if (request?.status !== "APPROVED") return Response.json({ error: "Solicite a substituição e aguarde a aprovação da Assistente de RH antes de enviar um novo documento." }, { status: 409 });
  }
  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const objectKey = `evaluation-files/${professional.house}/${professionalId}/sprint-${sprint}/${evaluationType}-${crypto.randomUUID()}.${extension}`;
  const safeName = file.name.replace(/["\\\r\n]/g, "_");
  await bucket.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type, contentDisposition: `inline; filename="${safeName}"` } });
  const now = new Date().toISOString();
  if (existing) await db.prepare(`INSERT INTO evaluation_file_history
    (id, professional_id, sprint, evaluation_type, object_key, filename, content_type, size_bytes, uploaded_by, uploaded_at, replaced_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), professionalId, sprint, evaluationType, existing.object_key, existing.filename,
      existing.content_type, existing.size_bytes, existing.uploaded_by, existing.uploaded_at, now).run();
  await db.prepare(`INSERT INTO evaluation_files
    (id, professional_id, sprint, evaluation_type, object_key, filename, content_type, size_bytes, uploaded_by, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(professional_id, sprint, evaluation_type) DO UPDATE SET object_key=excluded.object_key,
      filename=excluded.filename, content_type=excluded.content_type, size_bytes=excluded.size_bytes,
      uploaded_by=excluded.uploaded_by, uploaded_at=excluded.uploaded_at`)
    .bind(crypto.randomUUID(), professionalId, sprint, evaluationType, objectKey, file.name, file.type, file.size, uploadedBy, now).run();
  if (existing) await db.prepare(`UPDATE evaluation_replacement_requests SET status='COMPLETED', completed_at=?
    WHERE professional_id=? AND sprint=? AND evaluation_type=?`).bind(now, professionalId, sprint, evaluationType).run();
  await createNotification({ audience: "rh", title: existing ? "Prova substituída" : "Nova prova para conferência",
    message: `${uploadedBy} anexou ${file.name} para ${professional.name}, Sprint ${sprint}.`, targetModule: "Profissionais", professionalId, actor: uploadedBy });
  return Response.json({ ok: true, message: existing ? "Prova substituída com sucesso." : "Prova anexada com sucesso." });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["Supervisor", "Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const payload = await request.json() as { professionalId?: string; sprint?: number; evaluationType?: string; action?: "request" | "approve" };
  if (!payload.professionalId || !payload.sprint || !payload.evaluationType || !validTypes.has(payload.evaluationType))
    return Response.json({ error: "Profissional, Sprint e avaliação são obrigatórios." }, { status: 400 });
  const professional = await db.prepare("SELECT id, name, house FROM professionals WHERE id=? AND active=TRUE").bind(payload.professionalId)
    .first<{ id: string; name: string; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  const existing = await db.prepare("SELECT filename FROM evaluation_files WHERE professional_id=? AND sprint=? AND evaluation_type=?")
    .bind(payload.professionalId, payload.sprint, payload.evaluationType).first<{ filename: string }>();
  if (!existing) return Response.json({ error: "Não existe documento para substituir." }, { status: 404 });
  const now = new Date().toISOString();
  if (payload.action === "request" && auth.session.role === "Supervisor") {
    if (professional.house !== auth.session.house) return Response.json({ error: "Profissional de outra unidade." }, { status: 403 });
    const actor = `Supervisor ${professional.house}`;
    await db.prepare(`INSERT INTO evaluation_replacement_requests
      (professional_id, sprint, evaluation_type, status, requested_by, requested_at, approved_by, approved_at, completed_at)
      VALUES (?, ?, ?, 'PENDING', ?, ?, NULL, NULL, NULL)
      ON CONFLICT(professional_id, sprint, evaluation_type) DO UPDATE SET status='PENDING', requested_by=excluded.requested_by,
      requested_at=excluded.requested_at, approved_by=NULL, approved_at=NULL, completed_at=NULL`)
      .bind(payload.professionalId, payload.sprint, payload.evaluationType, actor, now).run();
    await createNotification({ audience: "rh", title: "Solicitação de substituição", message: `${actor} solicitou substituir ${existing.filename} de ${professional.name}, Sprint ${payload.sprint}.`, targetModule: "Profissionais", professionalId: professional.id, actor });
    return Response.json({ ok: true, status: "PENDING", message: "Solicitação enviada à Assistente de RH." });
  }
  if (payload.action === "approve" && auth.session.role === "Assistente de RH") {
    const pending = await db.prepare("SELECT status FROM evaluation_replacement_requests WHERE professional_id=? AND sprint=? AND evaluation_type=?")
      .bind(payload.professionalId, payload.sprint, payload.evaluationType).first<{ status: string }>();
    if (pending?.status !== "PENDING") return Response.json({ error: "Não há solicitação pendente para aprovar." }, { status: 409 });
    await db.prepare(`UPDATE evaluation_replacement_requests SET status='APPROVED', approved_by='Assistente de RH', approved_at=?
      WHERE professional_id=? AND sprint=? AND evaluation_type=?`).bind(now, payload.professionalId, payload.sprint, payload.evaluationType).run();
    await createNotification({ audience: "house", house: professional.house, title: "Substituição autorizada", message: `A Assistente de RH liberou a substituição de ${existing.filename} para ${professional.name}.`, targetModule: "Profissionais", professionalId: professional.id, actor: "Assistente de RH" });
    return Response.json({ ok: true, status: "APPROVED", message: "Substituição autorizada para o Supervisor." });
  }
  return Response.json({ error: "Ação não permitida para este perfil." }, { status: 403 });
}

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;
  const db = getD1(), bucket = getR2();
  await ensureSchema(db);
  const url = new URL(request.url);
  const metadata = await db.prepare(`SELECT f.object_key, f.filename, f.content_type, p.house FROM evaluation_files f
    JOIN professionals p ON p.id=f.professional_id
    WHERE f.professional_id=? AND f.sprint=? AND f.evaluation_type=?`)
    .bind(url.searchParams.get("professionalId") || "", Number(url.searchParams.get("sprint")), url.searchParams.get("evaluationType") || "")
    .first<{ object_key: string; filename: string; content_type: string; house: string }>();
  if (!metadata) return Response.json({ error: "Prova não encontrada." }, { status: 404 });
  if (["Supervisor", "Visualizador"].includes(auth.session.role) && metadata.house !== auth.session.house) {
    return Response.json({ error: "Arquivo de outra unidade." }, { status: 403 });
  }
  const object = await bucket.get(metadata.object_key);
  if (!object) return Response.json({ error: "Arquivo indisponível." }, { status: 404 });
  return new Response(object.body, { headers: {
    "Content-Type": metadata.content_type,
    "Content-Disposition": `inline; filename="${metadata.filename.replace(/["\\\r\n]/g, "_")}"`,
    "Cache-Control": "private, no-store",
  }});
}
