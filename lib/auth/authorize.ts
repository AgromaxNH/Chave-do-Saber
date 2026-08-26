import { getSession } from "./session";

export type Role =
  | "Administrador Geral"
  | "Supervisor"
  | "Assistente de RH"
  | "Visualizador"
  | "Colaborador";

export async function requireAuth() {
  const session = await getSession();

  if (!session) {
    return {
      ok: false as const,
      response: Response.json(
        { error: "Não autenticado." },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true as const,
    session,
  };
}

export async function requireRole(roles: Role[]) {
  const auth = await requireAuth();

  if (!auth.ok) {
    return auth;
  }

  if (!roles.includes(auth.session.role as Role)) {
    return {
      ok: false as const,
      response: Response.json(
        { error: "Acesso não autorizado." },
        { status: 403 }
      ),
    };
  }

  return auth;
}
