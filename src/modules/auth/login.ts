import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db/client";
import { appUser } from "@/db/schema/security";
import { hmacEmail, hmacIp } from "@/lib/hmac";
import { record } from "@/modules/audit/record";
import { auth } from "./config";
import { countRecentLoginFailures } from "./rate-limit";
import { getClientIp } from "./session";

export const GENERIC_LOGIN_ERROR = "Credenciales inválidas o cuenta inactiva.";
export const LOGIN_RATE_LIMIT_ERROR =
  "Demasiados intentos de inicio de sesión. Intente nuevamente más tarde.";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Inicio de sesión con correo y contraseña:
 * - límite 5 fallos/correo y 20/IP en 10 min (429 genérico);
 * - cada credencial fallida genera LOGIN_FAILED con HMAC de correo e IP;
 * - cuentas INACTIVAS no obtienen sesión;
 * - nunca se registran contraseñas ni tokens.
 */
export async function signInWithCredentials(raw: unknown, headers: Headers): Promise<Response> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const ip = getClientIp(headers);
  const detail = {
    email_hmac: hmacEmail(email),
    ip_hmac: hmacIp(ip),
  };

  const limit = await countRecentLoginFailures(email, ip);
  if (!limit.allowed) {
    await record({ operation: "LOGIN_FAILED", detail });
    return NextResponse.json({ error: LOGIN_RATE_LIMIT_ERROR }, { status: 429 });
  }

  const [account] = await getDb()
    .select({
      id: appUser.id,
      status: appUser.status,
      mustChangePassword: appUser.mustChangePassword,
    })
    .from(appUser)
    .where(eq(appUser.email, email))
    .limit(1);

  if (!account || account.status !== "ACTIVE") {
    await record({ operation: "LOGIN_FAILED", detail });
    return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
  }

  try {
    const response = await auth.api.signInEmail({
      body: { email, password: parsed.data.password },
      asResponse: true,
      headers,
    });

    if (response.status >= 400) {
      await record({ operation: "LOGIN_FAILED", userId: account.id, detail });
      return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
    }

    await record({ operation: "LOGIN_OK", userId: account.id, detail });
    if (account.mustChangePassword) {
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set("x-password-change-required", "true");
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    }
    return response;
  } catch {
    await record({ operation: "LOGIN_FAILED", userId: account.id, detail });
    return NextResponse.json({ error: GENERIC_LOGIN_ERROR }, { status: 401 });
  }
}
