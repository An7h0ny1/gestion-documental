import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db/client";
import { account, session, verification } from "@/db/schema/auth";
import { appUser } from "@/db/schema/security";
import { getBetterAuthSecret, getEnv } from "@/lib/env";
import { SESSION_COOKIE_PREFIX } from "@/lib/session-cookie";

/** Sesión deslizante: 30 min de inactividad, refresco cada 5 min. */
export const SESSION_IDLE_SECONDS = 30 * 60;
export const SESSION_UPDATE_AGE_SECONDS = 5 * 60;
/** Límite absoluto de 8 horas desde session.created_at. */
export const SESSION_ABSOLUTE_MAX_MS = 8 * 60 * 60 * 1000;

const env = getEnv();
const secureCookies = process.env.NODE_ENV === "production" || env.APP_URL.startsWith("https://");

/**
 * Better Auth 1.4.18 con ids numéricos (`generateId: "serial"`) y tabla de
 * usuario `app_user`. Las propiedades JS del esquema Drizzle son camelCase
 * (igual que los campos por defecto de Better Auth) y Drizzle las traduce a
 * columnas snake_case, por lo que no hace falta remapear `fields`.
 */
export const auth = betterAuth({
  baseURL: env.APP_URL,
  trustedOrigins: [env.APP_URL],
  secret: getBetterAuthSecret(),
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: { app_user: appUser, session, account, verification },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  user: {
    modelName: "app_user",
    additionalFields: {
      username: { type: "string", required: false, input: false, returned: true },
      status: {
        type: "string",
        required: false,
        input: false,
        defaultValue: "ACTIVE",
        returned: true,
      },
      mustChangePassword: {
        type: "boolean",
        required: false,
        input: false,
        defaultValue: false,
        returned: true,
      },
    },
  },
  session: {
    expiresIn: SESSION_IDLE_SECONDS,
    updateAge: SESSION_UPDATE_AGE_SECONDS,
    cookieCache: { enabled: false },
    disableSessionRefresh: false,
  },
  advanced: {
    cookiePrefix: SESSION_COOKIE_PREFIX,
    useSecureCookies: secureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      secure: secureCookies,
      sameSite: "lax",
      path: "/",
    },
    database: { generateId: "serial" },
  },
  // El límite de intentos se calcula desde audit_event (funciona en Vercel).
  rateLimit: { enabled: false },
  // En pruebas no hay ámbito de petición de Next.js para `cookies()`.
  plugins: process.env.VITEST ? [] : [nextCookies()],
});
