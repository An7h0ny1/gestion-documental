import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createdAt, identityId, optionalRestrictedRef, restrictedRef, updatedAt } from "./common";

export const appUser = pgTable(
  "app_user",
  {
    // Usuario de Better Auth adaptado a ids numéricos y snake_case en la base.
    id: identityId(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    username: text("username").unique(),
    status: text("status").notNull().default("ACTIVE").$type<"ACTIVE" | "INACTIVE">(),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [check("ck_app_user_status", sql`${table.status} IN ('ACTIVE', 'INACTIVE')`)],
);

export const role = pgTable("role", {
  id: identityId(),
  name: text("name").notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const userRole = pgTable(
  "user_role",
  {
    id: identityId(),
    userId: restrictedRef("user_id", () => appUser.id),
    roleId: restrictedRef("role_id", () => role.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("ux_user_role").on(table.userId, table.roleId),
    index("ix_user_role_role_id").on(table.roleId),
  ],
);

export const auditEvent = pgTable(
  "audit_event",
  {
    id: identityId(),
    userId: optionalRestrictedRef("user_id", () => appUser.id),
    operation: text("operation").notNull(),
    entity: text("entity"),
    entityId: bigint("entity_id", { mode: "number" }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    detail: jsonb("detail"),
    previousValues: jsonb("previous_values"),
    createdAt: createdAt(),
  },
  (table) => [
    check(
      "ck_audit_operation",
      sql`${table.operation} IN (
        'LOGIN_OK', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'DEACTIVATE',
        'VERIFY', 'ROLE_CHANGE', 'VIEW_PROTECTED', 'FILE_OPEN',
        'CONSULTATION_RESULT', 'SEED'
      )`,
    ),
    index("ix_audit_occurred_at").on(table.occurredAt),
    index("ix_audit_operation").on(table.operation),
  ],
);
