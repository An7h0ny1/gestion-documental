import { sql } from "drizzle-orm";
import { bigint, timestamp, type AnyPgColumn } from "drizzle-orm/pg-core";

/** Clave primaria numérica estándar de todas las tablas. */
export function identityId() {
  return bigint("id", { mode: "number" })
    .generatedAlwaysAsIdentity()
    .primaryKey();
}

/** Clave foránea obligatoria con ON DELETE RESTRICT. */
export function restrictedRef(name: string, ref: () => AnyPgColumn) {
  return bigint(name, { mode: "number" })
    .notNull()
    .references(ref, { onDelete: "restrict" });
}

/** Clave foránea opcional con ON DELETE RESTRICT. */
export function optionalRestrictedRef(name: string, ref: () => AnyPgColumn) {
  return bigint(name, { mode: "number" }).references(ref, {
    onDelete: "restrict",
  });
}

export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();

/** Fecha no anterior a otra, permitiendo NULL en cualquiera de las dos. */
export function notBeforeCheck(
  endColumn: AnyPgColumn,
  startColumn: AnyPgColumn,
) {
  return sql`${endColumn} IS NULL OR ${startColumn} IS NULL OR ${endColumn} >= ${startColumn}`;
}
