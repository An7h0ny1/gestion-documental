import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";

type DbGlobal = typeof globalThis & {
  __documentalPool?: Pool;
};

const globalForDb = globalThis as DbGlobal;

function getPool(): Pool {
  if (globalForDb.__documentalPool) {
    return globalForDb.__documentalPool;
  }

  const env = getEnv();
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__documentalPool = pool;
  }

  return pool;
}

export function getDb() {
  return drizzle({ client: getPool() });
}

export type Db = ReturnType<typeof getDb>;
export type DbExecutor = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function checkDatabaseConnection(): Promise<void> {
  await getPool().query("SELECT 1");
}

/** Cierra el pool compartido (útil en scripts y pruebas). */
export async function closeDb(): Promise<void> {
  if (globalForDb.__documentalPool) {
    const pool = globalForDb.__documentalPool;
    delete globalForDb.__documentalPool;
    await pool.end();
  }
}
