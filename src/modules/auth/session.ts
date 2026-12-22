import { eq } from "drizzle-orm";
import { headers as nextHeaders } from "next/headers";
import { getDb, type DbExecutor } from "@/db/client";
import { session as authSession } from "@/db/schema/auth";
import { appUser, role, userRole } from "@/db/schema/security";
import { SESSION_ABSOLUTE_MAX_MS, auth } from "./config";

export type SessionContext = {
  sessionId: number;
  sessionToken: string;
  sessionCreatedAt: Date;
  sessionExpiresAt: Date;
  userId: number;
  name: string;
  email: string;
  username: string | null;
  roles: string[];
  mustChangePassword: boolean;
};

/**
 * Obtiene y valida la sesión contra la base de datos en cada petición:
 * expiración deslizante, máximo absoluto de 8 horas, usuario ACTIVE y roles.
 * `headersOverride` permite invocarla desde route handlers y pruebas.
 */
export async function getSessionContext(headersOverride?: Headers): Promise<SessionContext | null> {
  const headers = headersOverride ?? (await nextHeaders());
  let result: Awaited<ReturnType<typeof auth.api.getSession>>;
  try {
    result = await auth.api.getSession({ headers });
  } catch {
    return null;
  }
  if (!result?.session || !result?.user) {
    return null;
  }

  const { session, user: authUser } = result;
  const userId = Number(authUser.id);
  const createdAt = new Date(session.createdAt);
  const expiresAt = new Date(session.expiresAt);
  const now = new Date();

  if (
    !Number.isFinite(userId) ||
    expiresAt <= now ||
    now.getTime() - createdAt.getTime() > SESSION_ABSOLUTE_MAX_MS
  ) {
    await revokeSessionByToken(session.token);
    return null;
  }

  const db = getDb();
  const [account] = await db
    .select({
      status: appUser.status,
      mustChangePassword: appUser.mustChangePassword,
    })
    .from(appUser)
    .where(eq(appUser.id, userId))
    .limit(1);

  if (account?.status !== "ACTIVE") {
    await revokeUserSessions(userId);
    return null;
  }

  const assignedRoles = await db
    .select({ name: role.name })
    .from(userRole)
    .innerJoin(role, eq(userRole.roleId, role.id))
    .where(eq(userRole.userId, userId));

  return {
    sessionId: Number(session.id),
    sessionToken: session.token,
    sessionCreatedAt: createdAt,
    sessionExpiresAt: expiresAt,
    userId,
    name: authUser.name ?? "",
    email: authUser.email ?? "",
    username: authUser.username ?? null,
    roles: assignedRoles.map((entry) => entry.name),
    mustChangePassword: account?.mustChangePassword ?? false,
  };
}

/** Revoca todas las sesiones de un usuario; se usa al desactivar la cuenta. */
export async function revokeUserSessions(userId: number, tx?: DbExecutor): Promise<void> {
  const executor = tx ?? getDb();
  await executor.delete(authSession).where(eq(authSession.userId, userId));
}

async function revokeSessionByToken(token: string): Promise<void> {
  await getDb().delete(authSession).where(eq(authSession.token, token));
}

/** Cabecera de IP del cliente (para calcular su HMAC en auditoría). */
export function getClientIp(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() ?? null;
}
