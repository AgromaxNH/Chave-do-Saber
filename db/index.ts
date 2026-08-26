import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient, types as pgTypes } from "pg";
import * as schema from "./schema";

pgTypes.setTypeParser(20, (value) => Number(value));

const globalState = globalThis as typeof globalThis & {
  __CHAVE_DO_SABER_POOL__?: Pool;
  __CHAVE_DO_SABER_DB_COMPAT__?: NodeDatabase;
  __CHAVE_DO_SABER_BUCKET__?: LocalBucket;
};

function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL não definida. Configure o PostgreSQL em .env.local.");
  }
  if (!globalState.__CHAVE_DO_SABER_POOL__) {
    globalState.__CHAVE_DO_SABER_POOL__ = new Pool({ connectionString });
  }
  return globalState.__CHAVE_DO_SABER_POOL__;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

export function getD1() {
  globalState.__CHAVE_DO_SABER_DB_COMPAT__ ??= new NodeDatabase(getPool());
  return globalState.__CHAVE_DO_SABER_DB_COMPAT__;
}

export function getR2() {
  const root = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");
  globalState.__CHAVE_DO_SABER_BUCKET__ ??= new LocalBucket(root);
  return globalState.__CHAVE_DO_SABER_BUCKET__;
}

type Queryable = Pool | PoolClient;

export class NodePreparedStatement {
  private params: any[] = [];

  constructor(private readonly database: NodeDatabase, readonly sql: string) {}

  bind(...values: unknown[]) {
    const statement = new NodePreparedStatement(this.database, this.sql);
    statement.params = values;
    return statement;
  }

  async all<T = Record<string, unknown>>() {
    const result = await this.database.query(this.sql, this.params);
    return { results: result.rows as T[], success: true };
  }

  async first<T = Record<string, unknown>>() {
    const result = await this.database.query(this.sql, this.params);
    return (result.rows[0] as T | undefined) ?? null;
  }

  async run() {
    const result = await this.database.query(this.sql, this.params);
    return { success: true, meta: { changes: result.rowCount ?? 0 } };
  }

  async executeOn(target: Queryable) {
    return this.database.query(this.sql, this.params, target);
  }
}

export class NodeDatabase {
  constructor(private readonly pool: Pool) {}

  prepare(sql: string) {
    return new NodePreparedStatement(this, sql);
  }

  async batch(statements: NodePreparedStatement[]) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const results = [];
      for (const statement of statements) {
        const result = await statement.executeOn(client);
        results.push({ success: true, results: result.rows, meta: { changes: result.rowCount ?? 0 } });
      }
      await client.query("COMMIT");
      return results;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async query(sql: string, params: any[] = [], target: Queryable = this.pool) {
    return target.query(convertQuestionMarks(sql), params);
  }
}

function convertQuestionMarks(sql: string) {
  let index = 0;
  let quote: "'" | '"' | null = null;
  let output = "";

  for (let cursor = 0; cursor < sql.length; cursor += 1) {
    const char = sql[cursor];
    if (quote) {
      output += char;
      if (char === quote) {
        if (sql[cursor + 1] === quote) {
          output += sql[cursor + 1];
          cursor += 1;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      output += char;
      continue;
    }
    if (char === "?") {
      index += 1;
      output += `$${index}`;
      continue;
    }
    output += char;
  }
  return output;
}

export class LocalBucket {
  constructor(private readonly root: string) {}

  private resolve(key: string) {
    const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
    const absolute = path.resolve(this.root, normalized);
    const root = path.resolve(this.root);
    if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
      throw new Error("Chave de arquivo inválida.");
    }
    return absolute;
  }

  async put(key: string, body: ReadableStream | ArrayBuffer | Uint8Array, _options?: unknown) {
    const filename = this.resolve(key);
    await mkdir(path.dirname(filename), { recursive: true });
    let bytes: Uint8Array;
    if (body instanceof ReadableStream) {
      bytes = new Uint8Array(await new Response(body).arrayBuffer());
    } else if (body instanceof ArrayBuffer) {
      bytes = new Uint8Array(body);
    } else {
      bytes = body;
    }
    await writeFile(filename, bytes);
    return { key };
  }

  async get(key: string) {
    try {
      const bytes = await readFile(this.resolve(key));
      return { body: new Uint8Array(bytes) };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") return null;
      throw error;
    }
  }

  async delete(key: string) {
    await rm(this.resolve(key), { force: true });
  }
}
