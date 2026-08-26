import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "../../../../lib/auth/session";

import { getDb } from "../../../../db";
import { portalUsers } from "../../../../db/schema";

export async function POST(request: Request) {
  const payload = await request.json() as {
    email?: string;
    password?: string;
  };

  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";

  if (!email || !password) {
    return Response.json(
      { error: "E-mail e senha são obrigatórios." },
      { status: 400 }
    );
  }

  const [user] = await getDb()
    .select()
    .from(portalUsers)
    .where(eq(portalUsers.email, email))
    .limit(1);

  if (!user) {
    return Response.json(
      { error: "E-mail ou senha incorretos." },
      { status: 401 }
    );
  }

  if (!user.active) {
    return Response.json(
      { error: "Este acesso está bloqueado." },
      { status: 403 }
    );
  }

  const validPassword = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!validPassword) {
    return Response.json(
      { error: "E-mail ou senha incorretos." },
      { status: 401 }
    );
  }

  await createSession({
    userId: user.id,
    email: user.email,
    role: user.role,
    house: user.house,
  });

  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      house: user.house,
    },
  });
}
