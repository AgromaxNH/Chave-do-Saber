import { getD1 } from "../../../db";
import { ensureNotificationsSchema } from "../../lib/notifications";

const validRoles = new Set(["admin", "rh", "supervisor", "house"]);

export async function GET(request: Request) {
  const db = getD1();
  await ensureNotificationsSchema();
  const url = new URL(request.url);
  const role = url.searchParams.get("role") || "";
  const house = url.searchParams.get("house") || "";
  const viewerKey = url.searchParams.get("viewerKey") || role;
  if (!validRoles.has(role)) return Response.json({ error: "Perfil inválido." }, { status: 400 });
  const conditions = role === "house"
    ? "(n.audience='house' AND n.house=?)"
    : role === "admin" ? "1=1" : "n.audience=?";
  const query = `SELECT n.*, CASE WHEN r.notification_id IS NULL THEN 0 ELSE 1 END is_read
    FROM portal_notifications n LEFT JOIN portal_notification_reads r
    ON r.notification_id=n.id AND r.viewer_key=? WHERE ${conditions}
    ORDER BY n.created_at DESC LIMIT 50`;
  const result = role === "house"
    ? await db.prepare(query).bind(viewerKey, house).all()
    : role === "admin" ? await db.prepare(query).bind(viewerKey).all() : await db.prepare(query).bind(viewerKey, role).all();
  return Response.json({ notifications: result.results });
}

export async function PATCH(request: Request) {
  const db = getD1();
  await ensureNotificationsSchema();
  const payload = await request.json() as { viewerKey?: string; notificationId?: string; all?: boolean };
  if (!payload.viewerKey) return Response.json({ error: "Visualizador obrigatório." }, { status: 400 });
  const now = new Date().toISOString();
  if (payload.all) {
    const ids = await db.prepare("SELECT id FROM portal_notifications ORDER BY created_at DESC LIMIT 100").all<{ id: string }>();
    if (ids.results.length) await db.batch(ids.results.map((item) => db.prepare(
      "INSERT INTO portal_notification_reads (notification_id, viewer_key, read_at) VALUES (?, ?, ?) ON CONFLICT(notification_id, viewer_key) DO NOTHING"
    ).bind(item.id, payload.viewerKey!, now)));
  } else if (payload.notificationId) {
    await db.prepare("INSERT INTO portal_notification_reads (notification_id, viewer_key, read_at) VALUES (?, ?, ?) ON CONFLICT(notification_id, viewer_key) DO NOTHING")
      .bind(payload.notificationId, payload.viewerKey, now).run();
  }
  return Response.json({ ok: true });
}
