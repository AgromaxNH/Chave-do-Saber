import { gunzipSync } from "node:zlib";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL não definida.");
}

const snapshotUrl = new URL("./source-portal-snapshot.json.gz.b64", import.meta.url);
const encoded = (await readFile(snapshotUrl, "utf8")).trim();
const snapshot = JSON.parse(gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function stableId(kind, ...parts) {
  return `${kind}-${createHash("sha256").update(parts.join("\u001f")).digest("hex").slice(0, 24)}`;
}

function toIso(value) {
  const match = String(value).match(/^(\d{2})\/(\d{2})\/(\d{4}), (\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return new Date().toISOString();
  const [, day, month, year, hour, minute, second] = match;
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}-03:00`).toISOString();
}

function splitDetail(detail) {
  const [code, ...rest] = String(detail).split(" · ");
  return { code: code.trim(), description: rest.join(" · ").trim() };
}

const client = await pool.connect();

try {
  await client.query("BEGIN");

  const professionalIds = new Map();
  let insertedProfessionals = 0;
  let updatedProfessionals = 0;
  let insertedTrainings = 0;
  let insertedEvaluations = 0;
  let insertedPractical = 0;

  for (const professional of snapshot.professionals) {
    const current = await client.query(
      "SELECT id FROM professionals WHERE lower(trim(name))=lower(trim($1)) LIMIT 1",
      [professional.name],
    );
    const id = current.rows[0]?.id ?? stableId("source-prof", professional.name);
    professionalIds.set(professional.name, id);

    const result = await client.query(`
      INSERT INTO professionals
        (id, name, position, house, unit, sprint, progress, status, active, created_at, updated_at)
      VALUES ($1, $2, 'Profissional técnico', $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET
        name=EXCLUDED.name,
        house=EXCLUDED.house,
        unit=EXCLUDED.unit,
        sprint=GREATEST(professionals.sprint, EXCLUDED.sprint),
        progress=GREATEST(professionals.progress, EXCLUDED.progress),
        status=CASE WHEN professionals.progress > EXCLUDED.progress THEN professionals.status ELSE EXCLUDED.status END,
        active=professionals.active OR EXCLUDED.active,
        updated_at=CURRENT_TIMESTAMP
      RETURNING (xmax = 0) AS inserted
    `, [id, professional.name, professional.house, professional.unit, professional.sprint,
      professional.progress, professional.status, professional.active]);

    if (result.rows[0]?.inserted) insertedProfessionals += 1;
    else updatedProfessionals += 1;
  }

  for (const [name, events] of Object.entries(snapshot.events)) {
    const professionalId = professionalIds.get(name);
    if (!professionalId) continue;

    for (const event of events) {
      const occurredAt = toIso(event.occurredAt);
      const { code, description } = splitDetail(event.detail);

      if (event.title === "Treinamento concluído" && code) {
        const result = await client.query(`
          INSERT INTO training_progress
            (id, professional_id, training_code, sprint, status, completed_at, source, updated_at)
          VALUES ($1, $2, $3, $4, 'APROVADO', $5, $6, $5)
          ON CONFLICT (professional_id, training_code) DO UPDATE SET
            status='APROVADO',
            sprint=GREATEST(training_progress.sprint, EXCLUDED.sprint),
            completed_at=COALESCE(training_progress.completed_at, EXCLUDED.completed_at),
            source=CASE WHEN training_progress.source IS NULL OR training_progress.source='' THEN EXCLUDED.source ELSE training_progress.source END,
            updated_at=GREATEST(training_progress.updated_at, EXCLUDED.updated_at)
          RETURNING (xmax = 0) AS inserted
        `, [stableId("source-training", name, code), professionalId, code, event.sprint,
          occurredAt, description || event.responsible]);
        if (result.rows[0]?.inserted) insertedTrainings += 1;
      }

      if (event.title === "Treinamento prático validado" && code) {
        const isNotApplicable = /não se aplica/i.test(description);
        const osMatch = description.match(/^OS\s+(.+)$/i);
        const result = await client.query(`
          INSERT INTO practical_validations
            (id, professional_id, training_code, sprint, evidence_type, os_number, justification,
             status, validated_by, validated_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, 'VALIDADO', $8, $9, $9)
          ON CONFLICT (professional_id, training_code) DO NOTHING
          RETURNING id
        `, [stableId("source-practical", name, code), professionalId, code, event.sprint,
          isNotApplicable ? "NAO_SE_APLICA" : "OS", osMatch?.[1] ?? null,
          isNotApplicable ? description : null, event.responsible, occurredAt]);
        if (result.rowCount) insertedPractical += 1;
      }

      if (event.title === "Avaliação validada") {
        const evaluationType = code.toLowerCase();
        const result = await client.query(`
          INSERT INTO evaluation_progress
            (id, professional_id, sprint, evaluation_type, status, updated_at)
          VALUES ($1, $2, $3, $4, 'OK', $5)
          ON CONFLICT (professional_id, sprint, evaluation_type) DO UPDATE SET
            status='OK', updated_at=GREATEST(evaluation_progress.updated_at, EXCLUDED.updated_at)
          RETURNING (xmax = 0) AS inserted
        `, [stableId("source-evaluation", name, event.sprint, evaluationType), professionalId,
          event.sprint, evaluationType, occurredAt]);
        if (result.rows[0]?.inserted) insertedEvaluations += 1;
      }
    }
  }

  const franciscoId = professionalIds.get("Francisco da Conceição Santos");
  if (franciscoId) {
    await client.query(`
      INSERT INTO sprint_advancements
        (id, professional_id, previous_sprint, new_sprint, advanced_by, advanced_at, snapshot_json)
      VALUES ($1, $2, 1, 2, 'Assistente de RH', '2026-08-20T20:47:55.000Z', $3)
      ON CONFLICT (id) DO NOTHING
    `, [stableId("source-advancement", "Francisco da Conceição Santos", "1", "2"), franciscoId,
      JSON.stringify({ source: snapshot.source, preservedFromSourcePortal: true })]);
  }

  const disabledUsers = [
    ["Supervisor de Serviços", "supervisor@agromaxnh.com.br", "Supervisor", "ANA"],
    ["Teste", "estagiosq1_ana@agromaxnh.com.br", "Visualizador", "ANA"],
  ];
  const unavailablePassword = await bcrypt.hash(randomUUID(), 12);
  for (const [name, email, role, house] of disabledUsers) {
    await client.query(`
      INSERT INTO portal_users
        (id, name, email, password_hash, role, house, active, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT (email) DO NOTHING
    `, [stableId("source-user", email), name, email, unavailablePassword, role, house]);
  }

  const summary = {
    source: snapshot.source,
    capturedAt: snapshot.capturedAt,
    insertedProfessionals,
    updatedProfessionals,
    insertedTrainings,
    insertedEvaluations,
    insertedPractical,
    documentsObserved: 2,
    note: "Sincronização aditiva; documentos binários não foram copiados sem acesso ao arquivo de origem.",
  };
  await client.query(`
    INSERT INTO academy_imports
      (id, filename, imported_by, total_rows, matched_rows, changed_rows, unmatched_rows,
       status, summary_json, created_at, applied_at)
    VALUES ($1, 'Portal de origem · sincronização preservada', 'Administrador Geral', $2, $2, $3, 0,
      'applied', $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT (id) DO NOTHING
  `, [stableId("source-import", snapshot.capturedAt), snapshot.professionals.length,
    insertedProfessionals + updatedProfessionals, JSON.stringify(summary)]);

  await client.query("COMMIT");
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
