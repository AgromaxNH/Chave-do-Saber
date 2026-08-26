import { getD1 } from "../../../db";
import { requireAuth, requireRole } from "../../../lib/auth/authorize";
import { createNotification } from "../../lib/notifications";

const validHouses = new Set(["ANA", "PGM", "STM", "TAI", "ALL"]);

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;
  const db = getD1();
  const requestedHouse = new URL(request.url).searchParams.get("house")?.toUpperCase() || "ALL";
  const house = ["Supervisor", "Visualizador"].includes(auth.session.role)
    ? auth.session.house || ""
    : requestedHouse;
  if (!validHouses.has(house)) {
    return Response.json({ error: "Casa inválida." }, { status: 400 });
  }
  const where = house === "ALL" ? "" : "WHERE p.house=?";
  const query = `SELECT s.id, s.professional_id, s.training_code, s.planned_date,
    s.created_by, s.created_at, s.updated_by, s.updated_at
    FROM training_schedules s
    JOIN professionals p ON p.id=s.professional_id ${where}`;
  const schedules = house === "ALL"
    ? await db.prepare(query).all()
    : await db.prepare(query).bind(house).all();
  const scheduleIds = (schedules.results as Array<{ id: string }>).map((item) => item.id);
  let history: unknown[] = [];
  if (scheduleIds.length) {
    const placeholders = scheduleIds.map(() => "?").join(",");
    const result = await db.prepare(`SELECT * FROM training_schedule_history
      WHERE schedule_id IN (${placeholders}) ORDER BY changed_at DESC LIMIT 100`)
      .bind(...scheduleIds).all();
    history = result.results;
  }
  return Response.json({ schedules: schedules.results, history });
}

export async function POST(request: Request) {
  const auth = await requireRole(["Supervisor"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  const payload = await request.json() as {
    professionalId?: string;
    trainingCode?: string;
    plannedDate?: string;
    entries?: Array<{ professionalId: string; trainingCode: string; plannedDate: string }>;
    actorRole?: string;
    actorName?: string;
    house?: string;
  };
  const professionalId = payload.professionalId?.trim();
  const trainingCode = payload.trainingCode?.trim();
  const plannedDate = payload.plannedDate?.trim();
  const sessionHouse = auth.session.house || "";
  const actorName = payload.actorName?.trim() || `Unidade ${sessionHouse}`;
  if (Array.isArray(payload.entries)) {
    const entries = payload.entries.filter((entry) =>
      entry.professionalId?.trim() && entry.trainingCode?.trim() && /^\d{4}-\d{2}-\d{2}$/.test(entry.plannedDate));
    if (!entries.length) return Response.json({ error: "Informe ao menos uma atividade com data." }, { status: 400 });
    let created = 0;
    const createdNames: string[] = [];
    for (const entry of entries) {
      const professional = await db.prepare("SELECT id, name, house FROM professionals WHERE id=? AND active=TRUE")
        .bind(entry.professionalId).first<{ id: string; name: string; house: string }>();
      if (!professional || sessionHouse !== professional.house) continue;
      const existing = await db.prepare("SELECT id FROM training_schedules WHERE professional_id=? AND training_code=?")
        .bind(entry.professionalId, entry.trainingCode).first<{ id: string }>();
      if (existing) continue;
      const now = new Date().toISOString();
      const scheduleId = crypto.randomUUID();
      await db.prepare(`INSERT INTO training_schedules
        (id, professional_id, training_code, planned_date, created_by, created_at, updated_by, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(scheduleId, entry.professionalId, entry.trainingCode, entry.plannedDate, actorName, now, actorName, now).run();
      await db.prepare(`INSERT INTO training_schedule_history
        (id, schedule_id, professional_id, training_code, previous_date, new_date, changed_by, action, changed_at)
        VALUES (?, ?, ?, ?, NULL, ?, ?, 'CRONOGRAMA', ?)`)
        .bind(crypto.randomUUID(), scheduleId, entry.professionalId, entry.trainingCode, entry.plannedDate, actorName, now).run();
      created++;
      createdNames.push(professional.name);
    }
    if (created) await createNotification({ audience: "rh", title: "Cronograma cadastrado",
      message: `${actorName} incluiu ${created} atividade(s) no cronograma${createdNames[0] ? ` de ${createdNames[0]}` : ""}.`, targetModule: "Cronograma", actor: actorName });
    return Response.json({ ok: true, created });
  }
  if (!professionalId || !trainingCode || !plannedDate || !/^\d{4}-\d{2}-\d{2}$/.test(plannedDate)) {
    return Response.json({ error: "Profissional, treinamento e data são obrigatórios." }, { status: 400 });
  }
  const professional = await db.prepare("SELECT id, name, house FROM professionals WHERE id=? AND active=TRUE")
    .bind(professionalId).first<{ id: string; name: string; house: string }>();
  if (!professional) return Response.json({ error: "Profissional ativo não encontrado." }, { status: 404 });
  if (sessionHouse !== professional.house) {
    return Response.json({ error: "Este acesso não pode programar profissionais de outra unidade." }, { status: 403 });
  }
  const existing = await db.prepare("SELECT id, planned_date FROM training_schedules WHERE professional_id=? AND training_code=?")
    .bind(professionalId, trainingCode).first<{ id: string; planned_date: string }>();
  const now = new Date().toISOString();
  if (existing) {
    return Response.json({ error: "Treinamento já programado. A data está bloqueada para preservar o registro." }, { status: 403 });
  }
  const scheduleId = crypto.randomUUID();
  await db.prepare(`INSERT INTO training_schedules
    (id, professional_id, training_code, planned_date, created_by, created_at, updated_by, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(scheduleId, professionalId, trainingCode, plannedDate, actorName, now, actorName, now).run();
  await db.prepare(`INSERT INTO training_schedule_history
    (id, schedule_id, professional_id, training_code, previous_date, new_date, changed_by, action, changed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), scheduleId, professionalId, trainingCode, null,
      plannedDate, actorName, "PROGRAMAÇÃO", now).run();
  await createNotification({ audience: "rh", title: "Cronograma cadastrado",
    message: `${actorName} programou uma atividade para ${professional.name}.`, targetModule: "Cronograma", professionalId, actor: actorName });
  return Response.json({ ok: true, action: "PROGRAMAÇÃO" });
}

export async function PATCH(request: Request) {
  const auth = await requireRole(["Supervisor"]);
  if (!auth.ok) return auth.response;
  const db = getD1();
  const payload = await request.json() as {
    scheduleId?: string; plannedDate?: string; actorRole?: string; actorName?: string; house?: string;
  };
  if (!payload.scheduleId || !payload.plannedDate || !/^\d{4}-\d{2}-\d{2}$/.test(payload.plannedDate)) {
    return Response.json({ error: "Registro e nova data são obrigatórios." }, { status: 400 });
  }
  const schedule = await db.prepare(`SELECT s.*, p.house, p.name professional_name FROM training_schedules s
    JOIN professionals p ON p.id=s.professional_id WHERE s.id=?`)
    .bind(payload.scheduleId).first<{
      id: string; professional_id: string; training_code: string; planned_date: string; house: string; professional_name: string;
    }>();
  if (!schedule) return Response.json({ error: "Cronograma não encontrado." }, { status: 404 });
  if (!auth.session.house || schedule.house !== auth.session.house) {
    return Response.json({ error: "Este acesso não pode editar o cronograma de outra casa." }, { status: 403 });
  }
  if (schedule.planned_date === payload.plannedDate) {
    return Response.json({ ok: true, changed: false });
  }
  const actorName = payload.actorName?.trim() || `Unidade ${auth.session.house}`;
  const now = new Date().toISOString();
  await db.prepare("UPDATE training_schedules SET planned_date=?, updated_by=?, updated_at=? WHERE id=?")
    .bind(payload.plannedDate, actorName, now, schedule.id).run();
  await db.prepare(`INSERT INTO training_schedule_history
    (id, schedule_id, professional_id, training_code, previous_date, new_date, changed_by, action, changed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'ALTERAÇÃO', ?)`)
    .bind(crypto.randomUUID(), schedule.id, schedule.professional_id, schedule.training_code,
      schedule.planned_date, payload.plannedDate, actorName, now).run();
  await createNotification({
    audience: "rh",
    title: "Cronograma alterado",
    message: `${actorName} alterou a data de uma atividade de ${schedule.professional_name} de ${new Date(`${schedule.planned_date}T12:00:00`).toLocaleDateString("pt-BR")} para ${new Date(`${payload.plannedDate}T12:00:00`).toLocaleDateString("pt-BR")}.`,
    targetModule: "Cronograma",
    professionalId: schedule.professional_id,
    actor: actorName,
  });
  return Response.json({ ok: true, changed: true, updatedAt: now });
}
