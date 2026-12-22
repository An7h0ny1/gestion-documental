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
  });

  if (!parsed.success) {
    throw new Error(formatEnvError(parsed.error));
  }

  return parsed.data;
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
