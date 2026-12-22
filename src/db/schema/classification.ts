import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  text,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import {
  createdAt,
  identityId,
  notBeforeCheck,
  optionalRestrictedRef,
  restrictedRef,
  updatedAt,
} from "./common";
import { documentaryUnit } from "./documentary_unit";

export const dependency = pgTable(
  "dependency",
  {
    id: identityId(),
    name: text("name").notNull(),
    code: text("code"),
    parentId: optionalRestrictedRef("parent_id", (): AnyPgColumn => dependency.id),
    validFrom: date("valid_from"),
    validTo: date("valid_to"),
    status: text("status")
      .notNull()
      .$type<"CURRENT" | "HISTORICAL">(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_dependency_status",
      sql`${table.status} IN ('CURRENT', 'HISTORICAL')`,
    ),
    check(
      "ck_dependency_valid_range",
      notBeforeCheck(table.validTo, table.validFrom),
    ),
    index("ix_dependency_parent_id").on(table.parentId),
  ],
);

export const archivalInstrument = pgTable(
  "archival_instrument",
  {
    id: identityId(),
    name: text("name").notNull(),
    instrumentType: text("instrument_type")
      .notNull()
      .$type<"CCD" | "TRD" | "TVD" | "OTHER">(),
    version: text("version").notNull(),
    approvedOn: date("approved_on"),
    validFrom: date("valid_from"),
    validTo: date("valid_to"),
    approvalReference: text("approval_reference"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_ai_instrument_type",
      sql`${table.instrumentType} IN ('CCD', 'TRD', 'TVD', 'OTHER')`,
    ),
    check(
      "ck_ai_valid_range",
      notBeforeCheck(table.validTo, table.validFrom),
    ),
  ],
);

export const instrumentEntry = pgTable(
  "instrument_entry",
  {
    id: identityId(),
    instrumentId: restrictedRef("instrument_id", () => archivalInstrument.id),
    dependencyId: restrictedRef("dependency_id", () => dependency.id),
    code: text("code"),
    series: text("series").notNull(),
    subseries: text("subseries"),
    validFrom: date("valid_from"),
    validTo: date("valid_to"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_ie_valid_range",
      notBeforeCheck(table.validTo, table.validFrom),
    ),
    index("ix_ie_instrument_id").on(table.instrumentId),
    index("ix_ie_dependency_id").on(table.dependencyId),
  ],
);

export const unitInstrumentReference = pgTable(
  "unit_instrument_reference",
  {
    id: identityId(),
    unitId: restrictedRef("unit_id", () => documentaryUnit.id),
    entryId: restrictedRef("entry_id", () => instrumentEntry.id),
    status: text("status")
      .notNull()
      .default("PENDING")
      .$type<"CONFIRMED" | "PENDING">(),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_uir_status",
      sql`${table.status} IN ('CONFIRMED', 'PENDING')`,
    ),
    index("ix_uir_unit_id").on(table.unitId),
    index("ix_uir_entry_id").on(table.entryId),
  ],
);

export const physicalLocation = pgTable(
  "physical_location",
  {
    id: identityId(),
    name: text("name").notNull(),
    locationType: text("location_type")
      .notNull()
      .$type<"DEPOSIT" | "SHELF" | "LEVEL" | "BOX" | "FOLDER" | "OTHER">(),
    parentId: optionalRestrictedRef(
      "parent_id",
      (): AnyPgColumn => physicalLocation.id,
    ),
    notes: text("notes"),
    status: text("status")
      .notNull()
      .default("PENDING")
      .$type<"ACTIVE" | "INACTIVE" | "PENDING">(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_pl_location_type",
      sql`${table.locationType} IN
        ('DEPOSIT', 'SHELF', 'LEVEL', 'BOX', 'FOLDER', 'OTHER')`,
    ),
    check(
      "ck_pl_status",
      sql`${table.status} IN ('ACTIVE', 'INACTIVE', 'PENDING')`,
    ),
    index("ix_pl_parent_id").on(table.parentId),
  ],
);

export const unitLocation = pgTable(
  "unit_location",
  {
    id: identityId(),
    unitId: restrictedRef("unit_id", () => documentaryUnit.id),
    locationId: restrictedRef("location_id", () => physicalLocation.id),
    startDate: date("start_date"),
    endDate: date("end_date"),
    status: text("status")
      .notNull()
      .default("PENDING")
      .$type<"CURRENT" | "HISTORICAL" | "PENDING">(),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_ul_status",
      sql`${table.status} IN ('CURRENT', 'HISTORICAL', 'PENDING')`,
    ),
    check(
      "ck_ul_date_range",
      notBeforeCheck(table.endDate, table.startDate),
    ),
    uniqueIndex("ux_unit_loc")
      .on(table.unitId, table.locationId)
      .where(sql`${table.endDate} IS NULL`),
    index("ix_ul_unit_id").on(table.unitId),
    index("ix_ul_location_id").on(table.locationId),
  ],
);
