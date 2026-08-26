import { getD1 } from "../../../db";
import { requireAuth, requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";

async function ensureSchema(db: D1Database) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS onboarding_documents (
    professional_id TEXT PRIMARY KEY,
    tna_status TEXT NOT NULL DEFAULT 'PENDENTE',
    term_status TEXT NOT NULL DEFAULT 'PENDENTE',
    updated_by TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`).run();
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
  const where = house === "ALL" ? "" : "WHERE p.house=?";
  const query = `SELECT p.id, p.name, p.house, p.unit, p.active, p.created_at,
    COALESCE(o.tna_status, 'REGULARIZADO') tna_status,
    COALESCE(o.term_status, 'REGULARIZADO') term_status,
    o.updated_by, o.updated_at
    FROM professionals p LEFT JOIN onboarding_documents o ON o.professional_id=p.id
    ${where} ORDER BY p.created_at DESC, p.name`;
  const result = house === "ALL"
    ? await db.prepare(query).all()
    : await db.prepare(query).bind(house).all();
  return Response.json({ onboarding: result.results });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Assistente de RH"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  await ensureSchema(db);
  const payload = await request.json() as {
    professionalId?: string; document?: "tna" | "term"; status?: string; updatedBy?: string;
  };
  if (!payload.professionalId || !["tna", "term"].includes(payload.document || "")) {
    return Response.json({ error: "Profissional e documento são obrigatórios." }, { status: 400 });
  }
  const status = payload.status === "REGULARIZADO" ? "REGULARIZADO" : "PENDENTE";
  await db.prepare(`INSERT INTO onboarding_documents
    (professional_id, tna_status, term_status, updated_by, updated_at)
    VALUES (?, 'PENDENTE', 'PENDENTE', ?, CURRENT_TIMESTAMP)
    ON CONFLICT(professional_id) DO NOTHING`).bind(payload.professionalId, payload.updatedBy || "Assistente de RH").run();
  const column = payload.document === "tna" ? "tna_status" : "term_status";
  await db.prepare(`UPDATE onboarding_documents SET ${column}=?, updated_by=?, updated_at=CURRENT_TIMESTAMP WHERE professional_id=?`)
    .bind(status, payload.updatedBy || "Assistente de RH", payload.professionalId).run();
  const professional = await db.prepare("SELECT name FROM professionals WHERE id=?").bind(payload.professionalId).first<{ name: string }>();
  await createNotification({ audience: "admin", title: "Onboarding atualizado", message: `${payload.document === "tna" ? "TNA" : "Termo de compromisso"} de ${professional?.name || "profissional"} foi alterado para ${status}.`, targetModule: "Profissionais", professionalId: payload.professionalId, actor: payload.updatedBy || auth.session.email });
  return Response.json({ ok: true });
}
