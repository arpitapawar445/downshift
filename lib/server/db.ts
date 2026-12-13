import { Pool, type PoolClient } from "pg";

/**
 * One Postgres pool per process. Next.js hot-reloads modules in dev, so the
 * pool is cached on globalThis to avoid leaking connections.
 */
const globalForPg = globalThis as unknown as { __downshiftPool?: Pool };

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (!globalForPg.__downshiftPool) {
    globalForPg.__downshiftPool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 5_000,
      ssl: url.includes("localhost") ? undefined : { rejectUnauthorized: false },
    });
  }
  return globalForPg.__downshiftPool;
}

export async function query<T extends Record<string, unknown>>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query(sql, params);
  return result.rows as T[];
}

export async function withClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}
