import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL es obligatoria.")
    .url("DATABASE_URL debe ser una URL de conexión válida."),
  APP_URL: z
    .string()
    .min(1, "APP_URL es obligatoria.")
    .url("APP_URL debe ser una URL válida."),
  AUDIT_HMAC_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
});

export type Env = z.infer<typeof envSchema>;

function formatEnvError(error: z.ZodError): string {
  const details = error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "env";
      return `- ${path}: ${issue.message}`;
    })
    .join("\n");

  return [
    "Error de configuración: faltan o son inválidas variables de entorno.",
    details,
    "Revise el archivo .env (puede usar .env.example como referencia).",
  ].join("\n");
}

export function validateEnv(values: Record<string, string | undefined>): Env {
  const parsed = envSchema.safeParse({
    DATABASE_URL: values.DATABASE_URL,
    APP_URL: values.APP_URL,
    AUDIT_HMAC_SECRET: values.AUDIT_HMAC_SECRET,
    BETTER_AUTH_SECRET: values.BETTER_AUTH_SECRET,
  });

  if (!parsed.success) {
    throw new Error(formatEnvError(parsed.error));
  }

  if (values.NODE_ENV === "production" && !parsed.data.AUDIT_HMAC_SECRET) {
    throw new Error(
      "Error de configuración: AUDIT_HMAC_SECRET es obligatoria en producción.",
    );
  }

  if (values.NODE_ENV === "production" && !parsed.data.BETTER_AUTH_SECRET) {
    throw new Error(
      "Error de configuración: BETTER_AUTH_SECRET es obligatoria en producción.",
    );
  }

  return parsed.data;
}

/**
 * Secreto para los HMAC de auditoría (correo e IP). En desarrollo existe un
 * valor de respaldo explícitamente no apto para producción.
 */
const DEV_AUDIT_HMAC_SECRET = "solo-desarrollo-audit-hmac-no-usar-en-produccion-000";
const DEV_BETTER_AUTH_SECRET =
  "solo-desarrollo-better-auth-no-usar-en-produccion-000";

export function getAuditHmacSecret(): string {
  const env = getEnv();
  return env.AUDIT_HMAC_SECRET ?? DEV_AUDIT_HMAC_SECRET;
}

export function getBetterAuthSecret(): string {
  const env = getEnv();
  return env.BETTER_AUTH_SECRET ?? DEV_BETTER_AUTH_SECRET;
}

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }

  cachedEnv = validateEnv(process.env);
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
