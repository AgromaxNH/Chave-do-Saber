import bcrypt from "bcryptjs";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "../../../db";
import { portalUsers } from "../../../db/schema";
import { requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";

const roles = [
  "Administrador Geral",
  "Supervisor",
  "Assistente de RH",
  "Visualizador",
] as const;

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nome deve possuir pelo menos 2 caracteres.")
    .max(120),

  email: z
    .string()
    .trim()
    .email("E-mail inválido.")
    .max(254)
    .transform((value) => value.toLowerCase())
    .refine(
      (value) => value.endsWith("@agromaxnh.com.br"),
      "Utilize um e-mail corporativo @agromaxnh.com.br."
    ),

  password: z
    .string()
    .min(8, "A senha deve possuir pelo menos 8 caracteres.")
    .max(128),

  role: z.enum(roles),

  house: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional(),
});

const updateUserSchema = z.object({
  id: z.string().uuid("ID inválido."),

  active: z.boolean().optional(),

  role: z.enum(roles).optional(),

  house: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional(),
});

export async function GET() {
  const auth = await requireRole([
    "Administrador Geral",
    "Assistente de RH",
  ]);

  if (!auth.ok) {
    return auth.response;
  }

  const rows = await getDb()
    .select({
      id: portalUsers.id,
      name: portalUsers.name,
      email: portalUsers.email,
      role: portalUsers.role,
      house: portalUsers.house,
      active: portalUsers.active,
      createdAt: portalUsers.createdAt,
      updatedAt: portalUsers.updatedAt,
    })
    .from(portalUsers)
    .orderBy(asc(portalUsers.name));

  return Response.json({
    users: rows,
  });
}

export async function POST(request: Request) {
  const auth = await requireRole([
    "Administrador Geral",
  ]);

  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        error: "JSON inválido.",
      },
      {
        status: 400,
      }
    );
  }

  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Dados inválidos.",
        fields: parsed.error.flatten().fieldErrors,
      },
      {
        status: 400,
      }
    );
  }

  const {
    name,
    email,
    password,
    role,
    house,
  } = parsed.data;

  try {
    const existing = await getDb()
      .select({
        id: portalUsers.id,
      })
      .from(portalUsers)
      .where(eq(portalUsers.email, email))
      .limit(1);

    if (existing.length > 0) {
      return Response.json(
        {
          error: "Este e-mail já está cadastrado.",
        },
        {
          status: 409,
        }
      );
    }

    const passwordHash = await bcrypt.hash(
      password,
      12
    );

    const [created] = await getDb()
      .insert(portalUsers)
      .values({
        id: crypto.randomUUID(),
        name,
        email,
        passwordHash,
        role,
        house: house || null,
      })
      .returning({
        id: portalUsers.id,
        name: portalUsers.name,
        email: portalUsers.email,
        role: portalUsers.role,
        house: portalUsers.house,
        active: portalUsers.active,
        createdAt: portalUsers.createdAt,
      });

    await createNotification({ audience: "admin", title: "Usuário adicionado", message: `${created.name} foi inserido com o perfil ${created.role}.`, targetModule: "Usuários", actor: auth.session.email });

    return Response.json(
      {
        user: created,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "Erro ao criar usuário:",
      error
    );

    return Response.json(
      {
        error: "Não foi possível criar o usuário.",
      },
      {
        status: 500,
      }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireRole([
    "Administrador Geral",
  ]);

  if (!auth.ok) {
    return auth.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        error: "JSON inválido.",
      },
      {
        status: 400,
      }
    );
  }

  const parsed = updateUserSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Dados inválidos.",
        fields: parsed.error.flatten().fieldErrors,
      },
      {
        status: 400,
      }
    );
  }

  const {
    id,
    active,
    role,
    house,
  } = parsed.data;

  const [updated] = await getDb()
    .update(portalUsers)
    .set({
      ...(active !== undefined && {
        active,
      }),

      ...(role !== undefined && {
        role,
      }),

      ...(house !== undefined && {
        house: house || null,
      }),

      updatedAt: new Date().toISOString(),
    })
    .where(eq(portalUsers.id, id))
    .returning({
      id: portalUsers.id,
      name: portalUsers.name,
      email: portalUsers.email,
      role: portalUsers.role,
      house: portalUsers.house,
      active: portalUsers.active,
      updatedAt: portalUsers.updatedAt,
    });

  if (!updated) {
    return Response.json(
      {
        error: "Usuário não encontrado.",
      },
      {
        status: 404,
      }
    );
  }

  await createNotification({ audience: "admin", title: active === false ? "Usuário inativado" : "Usuário alterado", message: `${updated.name} teve acesso, perfil ou unidade atualizados.`, targetModule: "Usuários", actor: auth.session.email });

  return Response.json({
    user: updated,
  });
}
