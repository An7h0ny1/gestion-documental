import type { Pool, PoolClient } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { closeDb } from "@/db/client";
import { resetEnvCache } from "@/lib/env";
import { getTestDatabaseUrl, resetTestDatabase } from "./test-db";

let pool: Pool;
let runSeed: () => Promise<{ applied: boolean }>;

type ExpectedError = { code: string; constraint?: string };

async function withRollback(fn: (client: PoolClient) => Promise<void>): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await fn(client);
  } finally {
    await client.query("ROLLBACK");
    client.release();
  }
}

/** Ejecuta una sentencia dentro de un savepoint y exige el error de base esperado. */
async function expectRejected(
  client: PoolClient,
  statement: string,
  expected: ExpectedError,
): Promise<void> {
  await client.query("SAVEPOINT probe");
  try {
    await client.query(statement);
    throw new Error(`La base debió rechazar: ${statement}`);
  } catch (error) {
    const dbError = error as { code?: string; constraint?: string };
    expect(dbError.code).toBe(expected.code);
    if (expected.constraint) {
      expect(dbError.constraint).toBe(expected.constraint);
    }
  } finally {
    await client.query("ROLLBACK TO SAVEPOINT probe");
    await client.query("RELEASE SAVEPOINT probe");
  }
}

describe("esquema y seed sobre PostgreSQL", () => {
  beforeAll(async () => {
    const url = getTestDatabaseUrl();
    process.env.DATABASE_URL = url;
    process.env.APP_URL ??= "http://localhost:3000";
    resetEnvCache();
    await closeDb();
    pool = await resetTestDatabase();
    ({ runSeed } = await import("@/db/seed"));
  }, 60_000);

  afterAll(async () => {
    await closeDb();
    await pool?.end();
  });

  it("aplica migraciones a una base vacía y repite el seed sin duplicar", async () => {
    expect(await runSeed()).toEqual({ applied: true });
    expect(await runSeed()).toEqual({ applied: false });

    const result = await pool.query(`
      SELECT
        (SELECT count(*)::int FROM dependency) AS dependencies,
        (SELECT count(*)::int FROM archival_instrument) AS instruments,
        (SELECT count(*)::int FROM person) AS people,
        (SELECT count(*)::int FROM person
          WHERE full_name = 'FICTICIO Ana María Homónima') AS homonyms,
        (SELECT count(*)::int FROM documentary_unit) AS units,
        (SELECT count(*)::int FROM digital_file) AS files,
        (SELECT count(*)::int FROM unit_file) AS unit_files,
        (SELECT count(*)::int FROM unit_location WHERE end_date IS NULL) AS current_locations,
        (SELECT count(*)::int FROM unit_location WHERE end_date IS NOT NULL) AS past_locations,
        (SELECT count(*)::int FROM person_document_reference WHERE person_id IS NULL) AS unidentified_references,
        (SELECT count(*)::int FROM audit_event WHERE operation = 'SEED') AS seed_markers
    `);

    expect(result.rows[0]).toEqual({
      dependencies: 2,
      instruments: 1,
      people: 40,
      homonyms: 2,
      units: 15,
      files: 30,
      unit_files: 30,
      current_locations: 15,
      past_locations: 1,
      unidentified_references: 2,
      seed_markers: 1,
    });

    const threeJpg = await pool.query(`
      SELECT count(*)::int AS total
      FROM unit_file uf
      JOIN digital_file df ON df.id = uf.file_id
      WHERE uf.unit_id = (SELECT min(id) FROM documentary_unit) AND df.format = 'JPG'
    `);
    expect(threeJpg.rows[0].total).toBe(3);

    const sharedPdf = await pool.query(`
      SELECT count(DISTINCT uf.unit_id)::int AS units
      FROM unit_file uf
      JOIN digital_file df ON df.id = uf.file_id
      WHERE df.format = 'PDF'
      GROUP BY df.id
      ORDER BY units DESC
      LIMIT 1
    `);
    expect(sharedPdf.rows[0].units).toBe(2);
  }, 60_000);

  it("audit_event es de solo inserción y rechaza operaciones no permitidas", async () => {
    await withRollback(async (client) => {
      await expectRejected(client, "UPDATE audit_event SET operation = 'CREATE'", {
        code: "42501",
      });
      await expectRejected(client, "DELETE FROM audit_event", {
        code: "42501",
      });
      await expectRejected(client, "TRUNCATE audit_event", {
        code: "42501",
      });
      await expectRejected(
        client,
        "INSERT INTO audit_event (operation) VALUES ('OPERACION_INVENTADA')",
        { code: "23514", constraint: "ck_audit_operation" },
      );
    });
  });

  it("la base rechaza mes sin año, rango invertido y demás incoherencias", async () => {
    await withRollback(async (client) => {
      await expectRejected(
        client,
        `INSERT INTO documentary_unit (title, title_search, start_month)
         VALUES ('FICTICIO mes sin año', 'ficticio mes sin ano', 3)`,
        { code: "23514", constraint: "ck_du_start_partial" },
      );

      await expectRejected(
        client,
        `INSERT INTO documentary_unit (title, title_search, start_year, end_year)
         VALUES ('FICTICIO rango invertido', 'ficticio rango invertido', 1980, 1976)`,
        { code: "23514", constraint: "ck_du_range_order" },
      );

      await expectRejected(
        client,
        `INSERT INTO unit_file (unit_id, file_id)
         SELECT id, 999999999 FROM documentary_unit LIMIT 1`,
        { code: "23503" },
      );

      await expectRejected(
        client,
        `INSERT INTO unit_file (unit_id, file_id, initial_page, is_active)
         SELECT unit_id, file_id, COALESCE(initial_page, 0), true
         FROM unit_file WHERE is_active LIMIT 1`,
        { code: "23505", constraint: "ux_unit_file" },
      );

      await expectRejected(
        client,
        `INSERT INTO person (full_name, name_search, id_type, id_number, identity_status)
         SELECT 'FICTICIO ident repetida', 'ficticio ident repetida', id_type, id_number, 'VERIFIED'
         FROM person WHERE identity_status = 'VERIFIED' LIMIT 1`,
        { code: "23505", constraint: "ux_person_ident" },
      );

      await expectRejected(
        client,
        `DELETE FROM person WHERE id = (
           SELECT person_id FROM person_document_reference
           WHERE person_id IS NOT NULL LIMIT 1
         )`,
        { code: "23503" },
      );

      await client.query("SAVEPOINT homonyms");
      await client.query(`
        INSERT INTO person (full_name, name_search, identity_status)
        VALUES
          ('FICTICIO Homónimo A', 'ficticio homonimo a', 'PENDING'),
          ('FICTICIO Homónimo A', 'ficticio homonimo a', 'PENDING')
      `);
      const homonyms = await client.query(
        `SELECT count(*)::int AS total FROM person WHERE full_name = 'FICTICIO Homónimo A'`,
      );
      expect(homonyms.rows[0].total).toBe(2);
      await client.query("ROLLBACK TO SAVEPOINT homonyms");
    });
  });
});
