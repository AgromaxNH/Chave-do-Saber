import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getDb() {
  return drizzle(getD1(), { schema });
}

export function getD1() {
  const runtimeEnv = (globalThis as typeof globalThis & {
    __CHAVE_DO_SABER_ENV__?: { DB?: D1Database; BUCKET?: R2Bucket };
  }).__CHAVE_DO_SABER_ENV__;
  const database = runtimeEnv?.DB;
  if (!database) {
    throw new Error(
      "Cloudflare D1 binding `DB` is unavailable. Set the `d1` field in .openai/hosting.json to `DB` or let your control plane inject the real binding values before using the database."
    );
  }
  return database;
}

export function getR2() {
  const runtimeEnv = (globalThis as typeof globalThis & {
    __CHAVE_DO_SABER_ENV__?: { BUCKET?: R2Bucket };
  }).__CHAVE_DO_SABER_ENV__;
  if (!runtimeEnv?.BUCKET) throw new Error("Cloudflare R2 binding `BUCKET` is unavailable.");
  return runtimeEnv.BUCKET;
}
