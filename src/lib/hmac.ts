import { createHmac } from "node:crypto";
import { getAuditHmacSecret } from "./env";

/**
 * Calcula un HMAC-SHA256 para guardar únicamente una huella de correo o IP en
 * audit_event, sin almacenar el valor original ni la contraseña.
 */
export function hmacDigest(value: string): string {
  return createHmac("sha256", getAuditHmacSecret())
    .update(value)
    .digest("hex");
}

/** Normaliza correo e IP antes de calcular el HMAC. */
export function hmacEmail(email: string): string {
  return hmacDigest(email.trim().toLowerCase());
}

export function hmacIp(ip: string | null | undefined): string {
  return hmacDigest((ip ?? "desconocida").trim());
}
