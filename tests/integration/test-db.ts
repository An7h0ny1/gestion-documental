import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/** Las pruebas solo pueden apuntar a una base de datos identificada como de pruebas. */
export function getTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "Se requiere TEST_DATABASE_URL (o DATABASE_URL) para las pruebas de integración.",
    );
  }

  const parsed = new URL(url);
  const dbName = parsed.pathname.replace(/^\//, "");
  if (!/test/i.test(dbName)) {
    throw new Error(
      `La base "${dbName}" no es una base de pruebas. Configure TEST_DATABASE_URL apuntando a una base con "test" en el nombre.`,
    );
  }

  return url;
}

async function ensureDatabaseExists(url: string): Promise<void> {
  const probe = new Pool({ connectionString: url });
  try {
    await probe.query("SELECT 1");
    return;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code !== "3D000") {
      throw error;
    }
  } finally {
    await probe.end();
  }

  const parsed = new URL(url);
  const dbName = parsed.pathname.replace(/^\//, "");
  parsed.pathname = "/postgres";
  const maintenance = new Pool({ connectionString: parsed.toString() });
  try {
    await maintenance.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
  } finally {
    await maintenance.end();
  }
}

/** Recrea el esquema desde las migraciones versionadas, sin desactivar ningún trigger. */
export async function resetTestDatabase(): Promise<Pool> {
  const url = getTestDatabaseUrl();
  await ensureDatabaseExists(url);

  const pool = new Pool({ connectionString: url });
  await pool.query("DROP SCHEMA IF EXISTS public CASCADE");
  await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
  await pool.query("CREATE SCHEMA public");

  const db = drizzle({ client: pool });
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "src/db/migrations"),
  });

  return pool;
}
