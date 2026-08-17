import { getD1, getR2 } from "../../../db";
import { createNotification } from "../../lib/notifications";

const validTypes = new Set(["technical", "behavioral", "practical", "one_to_one"]);
const validMimeTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
const maxSize = 10 * 1024 * 1024;

async function ensureSchema(db: D1Database) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS evaluation_files (
    id TEXT PRIMARY KEY, professional_id TEXT NOT NULL, sprint INTEGER NOT NULL,
    evaluation_type TEXT NOT NULL, object_key TEXT NOT NULL, filename TEXT NOT NULL,
    content_type TEXT NOT NULL, size_bytes INTEGER NOT NULL, uploaded_by TEXT NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(professional_id, sprint, evaluation_type))`).run();
}

export async function POST(request: Request) {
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
  const professional = await db.prepare("SELECT id, name, house FROM professionals WHERE id=? AND active=1").bind(professionalId).first<{ id: string; name: string; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  const existing = await db.prepare("SELECT object_key FROM evaluation_files WHERE professional_id=? AND sprint=? AND evaluation_type=?")
    .bind(professionalId, sprint, evaluationType).first<{ object_key: string }>();
  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const objectKey = `evaluation-files/${professional.house}/${professionalId}/sprint-${sprint}/${evaluationType}-${crypto.randomUUID()}.${extension}`;
  const safeName = file.name.replace(/["\\\r\n]/g, "_");
  await bucket.put(objectKey, file.stream(), { httpMetadata: { contentType: file.type, contentDisposition: `inline; filename="${safeName}"` } });
  const now = new Date().toISOString();
  await db.prepare(`INSERT INTO evaluation_files
    (id, professional_id, sprint, evaluation_type, object_key, filename, content_type, size_bytes, uploaded_by, uploaded_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(professional_id, sprint, evaluation_type) DO UPDATE SET object_key=excluded.object_key,
      filename=excluded.filename, content_type=excluded.content_type, size_bytes=excluded.size_bytes,
      uploaded_by=excluded.uploaded_by, uploaded_at=excluded.uploaded_at`)
    .bind(crypto.randomUUID(), professionalId, sprint, evaluationType, objectKey, file.name, file.type, file.size, uploadedBy, now).run();
  if (existing?.object_key && existing.object_key !== objectKey) await bucket.delete(existing.object_key);
  await createNotification({ audience: "rh", title: existing ? "Prova substituída" : "Nova prova para conferência",
    message: `${uploadedBy} anexou ${file.name} para ${professional.name}, Sprint ${sprint}.`, targetModule: "Profissionais", professionalId, actor: uploadedBy });
  return Response.json({ ok: true, message: existing ? "Prova substituída com sucesso." : "Prova anexada com sucesso." });
}

export async function GET(request: Request) {
  const db = getD1(), bucket = getR2();
  await ensureSchema(db);
  const url = new URL(request.url);
  const metadata = await db.prepare(`SELECT object_key, filename, content_type FROM evaluation_files
    WHERE professional_id=? AND sprint=? AND evaluation_type=?`)
    .bind(url.searchParams.get("professionalId") || "", Number(url.searchParams.get("sprint")), url.searchParams.get("evaluationType") || "")
    .first<{ object_key: string; filename: string; content_type: string }>();
  if (!metadata) return Response.json({ error: "Prova não encontrada." }, { status: 404 });
  const object = await bucket.get(metadata.object_key);
  if (!object) return Response.json({ error: "Arquivo indisponível." }, { status: 404 });
  return new Response(object.body, { headers: {
    "Content-Type": metadata.content_type,
    "Content-Disposition": `inline; filename="${metadata.filename.replace(/["\\\r\n]/g, "_")}"`,
    "Cache-Control": "private, no-store",
  }});
}
