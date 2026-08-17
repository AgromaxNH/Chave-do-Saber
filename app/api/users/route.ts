import { asc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { portalUsers } from "../../../db/schema";

const roles = new Set(["Administrador Geral", "Supervisor", "Assistente de RH", "Visualizador"]);

export async function GET() {
  const rows = await getDb().select().from(portalUsers).orderBy(asc(portalUsers.name));
  return Response.json({ users: rows });
}

export async function POST(request: Request) {
  const payload = await request.json() as {
    name?: string; email?: string; role?: string; house?: string | null;
  };
  const name = payload.name?.trim() ?? "";
  const email = payload.email?.trim().toLowerCase() ?? "";
  const role = payload.role?.trim() ?? "";
  if (!name || !email || !roles.has(role)) {
    return Response.json({ error: "Nome, e-mail e perfil válido são obrigatórios." }, { status: 400 });
  }
  if (!email.endsWith("@agromaxnh.com.br")) {
    return Response.json({ error: "Utilize um e-mail corporativo terminado em @agromaxnh.com.br." }, { status: 400 });
  }
  try {
    const [created] = await getDb().insert(portalUsers).values({
      id: crypto.randomUUID(),
      name,
      email,
      role,
      house: payload.house?.trim() || null,
    }).returning();
    return Response.json({ user: created }, { status: 201 });
  } catch {
    return Response.json({ error: "Este e-mail já está cadastrado." }, { status: 409 });
  }
}

export async function PATCH(request: Request) {
  const payload = await request.json() as { id?: string; active?: boolean; role?: string; house?: string | null };
  if (!payload.id) return Response.json({ error: "ID obrigatório." }, { status: 400 });
  const [updated] = await getDb().update(portalUsers).set({
    ...(payload.active !== undefined && { active: Boolean(payload.active) }),
    ...(payload.role !== undefined && { role: payload.role }),
    ...(payload.house !== undefined && { house: payload.house || null }),
    updatedAt: new Date().toISOString(),
  }).where(eq(portalUsers.id, payload.id)).returning();
  return Response.json({ user: updated });
}
