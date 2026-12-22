import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text } from "drizzle-orm/pg-core";
import {
  createdAt,
  identityId,
  optionalRestrictedRef,
  updatedAt,
} from "./common";
import { dependency } from "./classification";

export const documentaryUnit = pgTable(
  "documentary_unit",
  {
    id: identityId(),
    title: text("title").notNull(),
    titleSearch: text("title_search").notNull(),
    description: text("description"),
    producingDependencyId: optionalRestrictedRef(
      "producing_dependency_id",
      () => dependency.id,
    ),
    unitKind: text("unit_kind")
      .notNull()
      .default("PENDING")
      .$type<"SIMPLE" | "COMPOUND" | "PENDING">(),
    startYear: integer("start_year"),
    startMonth: integer("start_month"),
    startDay: integer("start_day"),
    endYear: integer("end_year"),
    endMonth: integer("end_month"),
    endDay: integer("end_day"),
    medium: text("medium"),
    descriptionStatus: text("description_status")
      .notNull()
      .default("PENDING")
      .$type<"PENDING" | "PARTIAL" | "VERIFIED">(),
    notes: text("notes"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    check(
      "ck_du_unit_kind",
      sql`${table.unitKind} IN ('SIMPLE', 'COMPOUND', 'PENDING')`,
    ),
    check(
      "ck_du_description_status",
      sql`${table.descriptionStatus} IN ('PENDING', 'PARTIAL', 'VERIFIED')`,
    ),
    check(
      "ck_du_start_partial",
      sql`${table.startMonth} IS NULL OR ${table.startYear} IS NOT NULL`,
    ),
    check(
      "ck_du_start_day_partial",
      sql`${table.startDay} IS NULL OR ${table.startMonth} IS NOT NULL`,
    ),
    check(
      "ck_du_start_month_range",
      sql`${table.startMonth} IS NULL OR ${table.startMonth} BETWEEN 1 AND 12`,
    ),
    check(
      "ck_du_start_day_range",
      sql`${table.startDay} IS NULL OR ${table.startDay} BETWEEN 1 AND 31`,
    ),
    check(
      "ck_du_end_partial",
      sql`${table.endMonth} IS NULL OR ${table.endYear} IS NOT NULL`,
    ),
    check(
      "ck_du_end_day_partial",
      sql`${table.endDay} IS NULL OR ${table.endMonth} IS NOT NULL`,
    ),
    check(
      "ck_du_end_month_range",
      sql`${table.endMonth} IS NULL OR ${table.endMonth} BETWEEN 1 AND 12`,
    ),
    check(
      "ck_du_end_day_range",
      sql`${table.endDay} IS NULL OR ${table.endDay} BETWEEN 1 AND 31`,
    ),
    check(
      "ck_du_range_order",
      sql`${table.startYear} IS NULL OR ${table.endYear} IS NULL
        OR ${table.startYear} < ${table.endYear}
        OR (${table.startYear} = ${table.endYear}
          AND (${table.startMonth} IS NULL OR ${table.endMonth} IS NULL
            OR ${table.startMonth} < ${table.endMonth}
            OR (${table.startMonth} = ${table.endMonth}
              AND (${table.startDay} IS NULL OR ${table.endDay} IS NULL
                OR ${table.startDay} <= ${table.endDay}))))`,
    ),
    check("ck_du_title_search", sql`length(btrim(${table.titleSearch})) > 0`),
    index("ix_du_year_range").on(table.startYear, table.endYear),
    index("ix_du_title_search").on(table.titleSearch),
    index("ix_du_title_search_trgm").using(
      "gin",
      sql`${table.titleSearch} gin_trgm_ops`,
    ),
    index("ix_du_producing_dependency_id").on(table.producingDependencyId),
  ],
);
