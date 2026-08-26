import { sql } from "drizzle-orm";
import { boolean, integer, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";

export const professionals = pgTable("professionals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  position: text("position").notNull().default("Profissional técnico"),
  house: text("house").notNull(),
  unit: text("unit").notNull(),
  sprint: integer("sprint").notNull().default(1),
  progress: integer("progress").notNull().default(0),
  status: text("status").notNull().default("Não iniciado"),
  active: boolean("active").notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
});

export const portalUsers = pgTable("portal_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  house: text("house"),
  active: boolean("active").notNull().default(true),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
});

export const trainingProgress = pgTable("training_progress", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id").notNull(),
  trainingCode: text("training_code").notNull(),
  sprint: integer("sprint").notNull(),
  status: text("status").notNull(),
  completedAt: text("completed_at"),
  source: text("source").notNull().default("CNHi Academy"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
}, (table) => [uniqueIndex("training_progress_professional_code_unique").on(table.professionalId, table.trainingCode)]);

export const academyImports = pgTable("academy_imports", {
  id: text("id").primaryKey(),
  filename: text("filename").notNull(),
  importedBy: text("imported_by").notNull(),
  totalRows: integer("total_rows").notNull().default(0),
  matchedRows: integer("matched_rows").notNull().default(0),
  changedRows: integer("changed_rows").notNull().default(0),
  unmatchedRows: integer("unmatched_rows").notNull().default(0),
  status: text("status").notNull(),
  summaryJson: text("summary_json"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  appliedAt: text("applied_at"),
});

export const evaluationProgress = pgTable("evaluation_progress", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id").notNull(),
  sprint: integer("sprint").notNull(),
  evaluationType: text("evaluation_type").notNull(),
  status: text("status").notNull().default("PENDENTE"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
}, (table) => [uniqueIndex("evaluation_progress_professional_sprint_type_unique")
  .on(table.professionalId, table.sprint, table.evaluationType)]);

export const evaluationFiles = pgTable("evaluation_files", {
  id: text("id").primaryKey(), professionalId: text("professional_id").notNull(),
  sprint: integer("sprint").notNull(), evaluationType: text("evaluation_type").notNull(),
  objectKey: text("object_key").notNull(), filename: text("filename").notNull(),
  contentType: text("content_type").notNull(), sizeBytes: integer("size_bytes").notNull(),
  uploadedBy: text("uploaded_by").notNull(), uploadedAt: text("uploaded_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
}, (table) => [uniqueIndex("evaluation_files_professional_sprint_type_unique")
  .on(table.professionalId, table.sprint, table.evaluationType)]);

export const practicalValidations = pgTable("practical_validations", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id").notNull(),
  trainingCode: text("training_code").notNull(),
  sprint: integer("sprint").notNull(),
  evidenceType: text("evidence_type").notNull(),
  osNumber: text("os_number"),
  justification: text("justification"),
  status: text("status").notNull().default("VALIDADO"),
  validatedBy: text("validated_by").notNull(),
  validatedAt: text("validated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
}, (table) => [uniqueIndex("practical_validations_professional_training_unique")
  .on(table.professionalId, table.trainingCode)]);

export const trainingSchedules = pgTable("training_schedules", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id").notNull(),
  trainingCode: text("training_code").notNull(),
  plannedDate: text("planned_date").notNull(),
  createdBy: text("created_by").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  updatedBy: text("updated_by").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
}, (table) => [uniqueIndex("training_schedules_professional_training_unique")
  .on(table.professionalId, table.trainingCode)]);

export const trainingScheduleHistory = pgTable("training_schedule_history", {
  id: text("id").primaryKey(),
  scheduleId: text("schedule_id").notNull(),
  professionalId: text("professional_id").notNull(),
  trainingCode: text("training_code").notNull(),
  previousDate: text("previous_date"),
  newDate: text("new_date").notNull(),
  changedBy: text("changed_by").notNull(),
  action: text("action").notNull(),
  changedAt: text("changed_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
});

export const sprintAdvancements = pgTable("sprint_advancements", {
  id: text("id").primaryKey(),
  professionalId: text("professional_id").notNull(),
  previousSprint: integer("previous_sprint").notNull(),
  newSprint: integer("new_sprint").notNull(),
  advancedBy: text("advanced_by").notNull(),
  advancedAt: text("advanced_at").notNull().default(sql`CURRENT_TIMESTAMP::text`),
  snapshotJson: text("snapshot_json"),
});
