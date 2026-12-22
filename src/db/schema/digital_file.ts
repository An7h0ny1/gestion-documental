import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import {
  createdAt,
  identityId,
  restrictedRef,
  updatedAt,
} from "./common";
import { documentaryUnit } from "./documentary_unit";

export const digitalFile = pgTable(
  "digital_file",
  {
    id: identityId(),
    fileName: text("file_name").notNull(),
    format: text("format").notNull(),
    mimeType: text("mime_type"),
    repository: text("repository").$type<"ONEDRIVE" | "LOCAL" | "OTHER">(),
    originalPath: text("original_path"),
    externalRef: text("external_ref"),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    sha256: text("sha256"),
    locationStatus: text("location_status")
      .notNull()
      .default("PENDING")
      .$type<"LOCATED" | "INACCESSIBLE" | "NOT_FOUND" | "PENDING">(),
    digitizedOn: date("digitized_on"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_df_repository",
      sql`${table.repository} IS NULL
        OR ${table.repository} IN ('ONEDRIVE', 'LOCAL', 'OTHER')`,
    ),
    check(
      "ck_df_location_status",
      sql`${table.locationStatus} IN
        ('LOCATED', 'INACCESSIBLE', 'NOT_FOUND', 'PENDING')`,
    ),
    check(
      "ck_df_size_bytes",
      sql`${table.sizeBytes} IS NULL OR ${table.sizeBytes} >= 0`,
    ),
    index("ix_df_file_name").on(table.fileName),
  ],
);

export const unitFile = pgTable(
  "unit_file",
  {
    id: identityId(),
    unitId: restrictedRef("unit_id", () => documentaryUnit.id),
    fileId: restrictedRef("file_id", () => digitalFile.id),
    sequence: integer("sequence"),
    initialPage: integer("initial_page"),
    finalPage: integer("final_page"),
    relationStatus: text("relation_status")
      .notNull()
      .default("PENDING")
      .$type<"CONFIRMED" | "PENDING">(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_uf_relation_status",
      sql`${table.relationStatus} IN ('CONFIRMED', 'PENDING')`,
    ),
    check(
      "ck_uf_initial_page",
      sql`${table.initialPage} IS NULL OR ${table.initialPage} > 0`,
    ),
    check(
      "ck_uf_final_page",
      sql`${table.finalPage} IS NULL OR ${table.initialPage} IS NULL
        OR ${table.finalPage} >= ${table.initialPage}`,
    ),
    uniqueIndex("ux_unit_file")
      .on(
        table.unitId,
        table.fileId,
        sql`COALESCE(${table.initialPage}, 0)`,
      )
      .where(sql`${table.isActive}`),
    index("ix_uf_unit_id").on(table.unitId),
    index("ix_uf_file_id").on(table.fileId),
  ],
);
