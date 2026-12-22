import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { auditEvent } from "@/db/schema/security";
import { hmacEmail, hmacIp } from "@/lib/hmac";

export const LOGIN_WINDOW_MS = 10 * 60 * 1000;
export const MAX_LOGIN_FAILURES_PER_EMAIL = 5;
export const MAX_LOGIN_FAILURES_PER_IP = 20;

export type LoginLimitResult = {
  allowed: boolean;
  emailFailures: number;
  ipFailures: number;
};

/** Regla pura de límite: 5 fallos por correo y 20 por IP en 10 minutos. */
export function evaluateLoginLimit(
  emailFailures: number,
  ipFailures: number,
): LoginLimitResult {
  return {
    allowed:
      emailFailures < MAX_LOGIN_FAILURES_PER_EMAIL &&
      ipFailures < MAX_LOGIN_FAILURES_PER_IP,
    emailFailures,
    ipFailures,
  };
}

/**
 * Cuenta los LOGIN_FAILED de la ventana usando únicamente HMAC de correo e IP,
 * de modo que funciona con bases efímeras (Vercel) y sin exponer datos.
 */
export async function countRecentLoginFailures(
  email: string,
  ip: string | null,
  now: Date = new Date(),
): Promise<LoginLimitResult> {
  const since = new Date(now.getTime() - LOGIN_WINDOW_MS);
  const emailHmac = hmacEmail(email);
  const ipHmac = hmacIp(ip);
  const db = getDb();

  const [byEmail] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(auditEvent)
    .where(
      and(
        eq(auditEvent.operation, "LOGIN_FAILED"),
        gte(auditEvent.occurredAt, since),
        sql`${auditEvent.detail} ->> 'email_hmac' = ${emailHmac}`,
      ),
    );

  const [byIp] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(auditEvent)
    .where(
      and(
        eq(auditEvent.operation, "LOGIN_FAILED"),
        gte(auditEvent.occurredAt, since),
        sql`${auditEvent.detail} ->> 'ip_hmac' = ${ipHmac}`,
      ),
    );

  return evaluateLoginLimit(Number(byEmail?.total ?? 0), Number(byIp?.total ?? 0));
}
