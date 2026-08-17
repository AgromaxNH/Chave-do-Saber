import { getD1 } from "../../db";

export type NotificationAudience = "admin" | "rh" | "supervisor" | "house";

export async function ensureNotificationsSchema() {
  const db = getD1();
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS portal_notifications (
      id TEXT PRIMARY KEY, audience TEXT NOT NULL, house TEXT, title TEXT NOT NULL,
      message TEXT NOT NULL, target_module TEXT NOT NULL, professional_id TEXT,
      actor TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`),
    db.prepare(`CREATE INDEX IF NOT EXISTS portal_notifications_audience_idx
      ON portal_notifications(audience, house, created_at)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS portal_notification_reads (
      notification_id TEXT NOT NULL, viewer_key TEXT NOT NULL, read_at TEXT NOT NULL,
      PRIMARY KEY(notification_id, viewer_key))`),
  ]);
}

export async function createNotification(input: {
  audience: NotificationAudience; house?: string | null; title: string; message: string;
  targetModule: string; professionalId?: string | null; actor: string;
}) {
  const db = getD1();
  await ensureNotificationsSchema();
  await db.prepare(`INSERT INTO portal_notifications
    (id, audience, house, title, message, target_module, professional_id, actor, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(crypto.randomUUID(), input.audience, input.house || null, input.title, input.message,
      input.targetModule, input.professionalId || null, input.actor, new Date().toISOString()).run();
}
