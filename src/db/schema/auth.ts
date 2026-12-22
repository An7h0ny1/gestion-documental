import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import {
  createdAt,
  identityId,
  restrictedRef,
  updatedAt,
} from "./common";
import { appUser } from "./security";

/**
 * Tablas exigidas por Better Auth 1.4.18 (getAuthTables), adaptadas a
 * ids BIGINT y nombres de columna snake_case. En Fase 3 se configurarán los
 * `fieldName` de Better Auth para que coincidan con estas columnas.
 */
export const session = pgTable(
  "session",
  {
    id: identityId(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: restrictedRef("user_id", () => appUser.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("ix_session_user_id").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: identityId(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: restrictedRef("user_id", () => appUser.id),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("ix_account_user_id").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: identityId(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("ix_verification_identifier").on(table.identifier)],
);
