import { eq, sql } from "drizzle-orm";
import { closeDb, getDb } from "./client";
import {
  seedDependencies,
  seedDocumentaryTypes,
  seedFiles,
  seedInstrument,
  seedInstrumentEntry,
  seedLocations,
  seedPeople,
  seedPersonReferences,
  seedUnitFileLinks,
  seedUnits,
} from "./seed-data";
import * as schema from "./schema";
import { normalizeSearch } from "@/lib/normalize";

const ADVISORY_LOCK_KEY = 20260222;
export const SEED_MARKER_OPERATION = "SEED";

/** En producción no se admiten datos ficticios bajo ninguna circunstancia. */
export function assertSeedAllowed(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): void {
  if (nodeEnv === "production") {
    throw new Error("db:seed no puede ejecutarse cuando NODE_ENV=production.");
  }
}

export type SeedResult = { applied: boolean };

/**
 * Inserta el conjunto ficticio una sola vez, en una transacción con advisory lock.
 * Comprueba la marca SEED antes de insertar; si algo falla, la transacción
 * revierte por completo sin dejar datos a medias ni desactivar el trigger de auditoría.
 */
export async function runSeed(): Promise<SeedResult> {
  assertSeedAllowed();
  const db = getDb();

  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${ADVISORY_LOCK_KEY})`);

    const marker = await tx
      .select({ id: schema.auditEvent.id })
      .from(schema.auditEvent)
      .where(eq(schema.auditEvent.operation, SEED_MARKER_OPERATION))
      .limit(1);

    if (marker.length > 0) {
      return { applied: false };
    }

    const dependencies = await tx
      .insert(schema.dependency)
      .values(seedDependencies)
      .returning({ id: schema.dependency.id });

    const [instrument] = await tx
      .insert(schema.archivalInstrument)
      .values(seedInstrument)
      .returning({ id: schema.archivalInstrument.id });

    const [entry] = await tx
      .insert(schema.instrumentEntry)
      .values({
        ...seedInstrumentEntry,
        instrumentId: instrument.id,
        dependencyId: dependencies[0].id,
      })
      .returning({ id: schema.instrumentEntry.id });

    const createdLocations: { id: number }[] = [];
    for (const location of seedLocations) {
      const [created] = await tx
        .insert(schema.physicalLocation)
        .values({
          name: location.name,
          locationType: location.locationType,
          parentId:
            location.parentIndex === null
              ? null
              : createdLocations[location.parentIndex].id,
          status: location.status,
          notes: "FICTICIO - ubicación de prueba",
        })
        .returning({ id: schema.physicalLocation.id });
      createdLocations.push(created);
    }

    const people = await tx
      .insert(schema.person)
      .values(seedPeople)
      .returning({ id: schema.person.id });

    const documentaryTypes = await tx
      .insert(schema.documentaryType)
      .values(seedDocumentaryTypes)
      .returning({ id: schema.documentaryType.id });

    const units = await tx
      .insert(schema.documentaryUnit)
      .values(
        seedUnits.map((unit) => ({
          title: unit.title,
          titleSearch: unit.titleSearch,
          description: unit.description,
          producingDependencyId: dependencies[unit.producingDependencyIndex].id,
          unitKind: unit.unitKind,
          startYear: unit.startYear,
          startMonth: unit.startMonth,
          startDay: unit.startDay,
          endYear: unit.endYear,
          endMonth: unit.endMonth,
          endDay: unit.endDay,
          medium: unit.medium,
          descriptionStatus: unit.descriptionStatus,
          notes: unit.notes,
        })),
      )
      .returning({ id: schema.documentaryUnit.id });

    const files = await tx
      .insert(schema.digitalFile)
      .values(seedFiles)
      .returning({ id: schema.digitalFile.id });

    await tx.insert(schema.unitFile).values(
      seedUnitFileLinks.map((link) => ({
        unitId: units[link.unitIndex].id,
        fileId: files[link.fileIndex].id,
        sequence: link.sequence,
        initialPage: link.initialPage,
        finalPage: link.finalPage,
        relationStatus: "CONFIRMED" as const,
        isActive: true,
      })),
    );

    await tx.insert(schema.unitDocumentaryType).values(
      units.map((unit, index) => ({
        unitId: unit.id,
        typeId: documentaryTypes[index % documentaryTypes.length].id,
      })),
    );

    await tx.insert(schema.unitInstrumentReference).values(
      units.map((unit, index) => ({
        unitId: unit.id,
        entryId: entry.id,
        status: (index % 2 === 0 ? "CONFIRMED" : "PENDING") as
          | "CONFIRMED"
          | "PENDING",
        notes: "FICTICIO - referencia instrumental de prueba",
        isActive: true,
      })),
    );

    // Una caja trasladada: la ubicación anterior queda cerrada y la nueva vigente.
    await tx.insert(schema.unitLocation).values([
      {
        unitId: units[0].id,
        locationId: createdLocations[2].id,
        startDate: "1970-01-01",
        endDate: "1985-06-30",
        status: "HISTORICAL",
        notes: "FICTICIO - caja trasladada",
      },
      {
        unitId: units[0].id,
        locationId: createdLocations[3].id,
        startDate: "1985-07-01",
        endDate: null,
        status: "CURRENT",
        notes: "FICTICIO - ubicación actual",
      },
      ...units.slice(1).map((unit) => ({
        unitId: unit.id,
        locationId: createdLocations[3].id,
        startDate: null,
        endDate: null,
        status: "PENDING" as const,
        notes: "FICTICIO - ubicación pendiente de verificación",
      })),
    ]);

    await tx.insert(schema.personDocumentReference).values(
      seedPersonReferences.map((reference) => ({
        unitId: units[reference.unitIndex].id,
        personId:
          reference.personIndex === null
            ? null
            : people[reference.personIndex].id,
        fileId:
          reference.fileIndex === null ? null : files[reference.fileIndex].id,
        page: reference.page,
        folio: reference.folio,
        nameAsWritten: reference.nameAsWritten,
        nameSearch: normalizeSearch(reference.nameAsWritten),
        identificationStatus: reference.identificationStatus,
        evidence:
          reference.identificationStatus === "PENDING"
            ? null
            : "FICTICIO - evidencia de prueba",
        notes: "FICTICIO - referencia de prueba",
        isActive: true,
      })),
    );

    await tx.insert(schema.auditEvent).values({
      operation: SEED_MARKER_OPERATION,
      detail: { scope: "fictitious", version: 1 },
    });

    return { applied: true };
  });
}

async function main(): Promise<void> {
  try {
    const result = await runSeed();
    console.log(
      result.applied
        ? "db:seed: datos ficticios insertados."
        : "db:seed: la marca SEED ya existe; no se duplicaron datos.",
    );
  } finally {
    await closeDb();
  }
}

const invokedPath = process.argv[1];
if (invokedPath && /(^|[\\/])seed\.(ts|js)$/.test(invokedPath)) {
  main().catch((error: unknown) => {
    console.error("db:seed falló:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
