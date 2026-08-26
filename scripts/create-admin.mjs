import bcrypt from "bcryptjs";
import pg from "pg";
import crypto from "node:crypto";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL não definida.");
}

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
  console.error(
    "Uso: node scripts/create-admin.mjs email senha"
  );

  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
});

try {
  const passwordHash = await bcrypt.hash(password, 12);

  await pool.query(
    `
      INSERT INTO portal_users (
        id,
        name,
        email,
        password_hash,
        role,
        house,
        active,
        created_at,
        updated_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        NULL,
        TRUE,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (email)
      DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        role = EXCLUDED.role,
        active = TRUE,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      crypto.randomUUID(),
      "Administrador Geral",
      email.trim().toLowerCase(),
      passwordHash,
      "Administrador Geral",
    ]
  );

  console.log(`Administrador criado/atualizado: ${email}`);
} finally {
  await pool.end();
}