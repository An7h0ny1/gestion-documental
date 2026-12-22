import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import {
  createdAt,
  identityId,
  optionalRestrictedRef,
  restrictedRef,
  updatedAt,
} from "./common";
import { documentaryUnit } from "./documentary_unit";
import { digitalFile } from "./digital_file";

export const person = pgTable(
  "person",
  {
    id: identityId(),
    fullName: text("full_name").notNull(),
    nameSearch: text("name_search").notNull(),
    idType: text("id_type"),
    idNumber: text("id_number"),
    identityStatus: text("identity_status")
      .notNull()
      .default("PENDING")
      .$type<"PENDING" | "VERIFIED" | "AMBIGUOUS">(),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_person_identity_status",
      sql`${table.identityStatus} IN ('PENDING', 'VERIFIED', 'AMBIGUOUS')`,
    ),
    check(
      "ck_person_ident_pair",
      sql`(${table.idType} IS NULL AND ${table.idNumber} IS NULL)
        OR (${table.idType} IS NOT NULL AND ${table.idNumber} IS NOT NULL)`,
    ),
    check(
      "ck_person_verified_name",
      sql`${table.identityStatus} <> 'VERIFIED' OR length(btrim(${table.fullName})) > 0`,
    ),
    check("ck_person_name_search", sql`length(btrim(${table.nameSearch})) > 0`),
    uniqueIndex("ux_person_ident")
      .on(table.idType, table.idNumber)
      .where(
        sql`${table.identityStatus} = 'VERIFIED' AND ${table.idNumber} IS NOT NULL`,
      ),
    index("ix_person_name_search").on(table.nameSearch),
    index("ix_person_name_search_trgm").using(
      "gin",
      sql`${table.nameSearch} gin_trgm_ops`,
    ),
  ],
);

export const personDocumentReference = pgTable(
  "person_document_reference",
  {
    id: identityId(),
    unitId: restrictedRef("unit_id", () => documentaryUnit.id),
    personId: optionalRestrictedRef("person_id", () => person.id),
    fileId: optionalRestrictedRef("file_id", () => digitalFile.id),
    page: integer("page"),
    folio: text("folio"),
    nameAsWritten: text("name_as_written").notNull(),
    nameSearch: text("name_search").notNull(),
    identificationStatus: text("identification_status")
      .notNull()
      .default("PENDING")
      .$type<"PENDING" | "MATCHED" | "VERIFIED">(),
    evidence: text("evidence"),
    notes: text("notes"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_pdr_identification_status",
      sql`${table.identificationStatus} IN ('PENDING', 'MATCHED', 'VERIFIED')`,
    ),
    check(
      "ck_pdr_identified_person",
      sql`${table.identificationStatus} NOT IN ('VERIFIED', 'MATCHED')
        OR ${table.personId} IS NOT NULL`,
    ),
    check("ck_pdr_page", sql`${table.page} IS NULL OR ${table.page} > 0`),
    check("ck_pdr_name_search", sql`length(btrim(${table.nameSearch})) > 0`),
    index("ix_pdr_name_search").on(table.nameSearch),
    index("ix_pdr_name_search_trgm").using(
      "gin",
      sql`${table.nameSearch} gin_trgm_ops`,
    ),
    index("ix_pdr_person_id").on(table.personId),
    index("ix_pdr_unit_id").on(table.unitId),
    index("ix_pdr_file_id").on(table.fileId),
  ],
);

export const documentaryType = pgTable("documentary_type", {
  id: identityId(),
  name: text("name").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const unitDocumentaryType = pgTable(
  "unit_documentary_type",
  {
    id: identityId(),
    unitId: restrictedRef("unit_id", () => documentaryUnit.id),
    typeId: restrictedRef("type_id", () => documentaryType.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("ux_unit_documentary_type").on(table.unitId, table.typeId),
    index("ix_unit_documentary_type_type_id").on(table.typeId),
  ],
);
