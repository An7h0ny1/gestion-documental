import { getDb, type DbExecutor } from "@/db/client";
import { auditEvent } from "@/db/schema";
import { maskIdentifier } from "@/lib/mask";

export const AUDIT_OPERATIONS = [
  "LOGIN_OK",
  "LOGIN_FAILED",
  "CREATE",
  "UPDATE",
  "DEACTIVATE",
  "VERIFY",
  "ROLE_CHANGE",
  "VIEW_PROTECTED",
  "FILE_OPEN",
  "CONSULTATION_RESULT",
] as const;

export type AuditOperation = (typeof AUDIT_OPERATIONS)[number];

export type AuditRecordInput = {
  operation: AuditOperation;
  userId?: number | null;
  entity?: string | null;
  entityId?: number | null;
  detail?: Record<string, unknown>;
  previousValues?: Record<string, unknown>;
};

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

const FORBIDDEN_KEYS = new Set([
  "password",
  "passwordconfirm",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "idtoken",
  "secret",
  "apikey",
  "authorization",
  "cookie",
  "setcookie",
  "sessiontoken",
]);

const SENSITIVE_KEYS = new Set([
  "identification",
  "identificationnumber",
  "nationalid",
  "salary",
  "amount",
  "email",
  "ip",
  "ipaddress",
  "phone",
]);

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function sanitizeAuditValue(value: unknown): JsonValue | undefined {
  if (value === null || typeof value === "boolean" || typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    return value.length > 1000 ? value.slice(0, 1000) : value;
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeAuditValue(item))
      .filter((item): item is JsonValue => item !== undefined);
  }
  if (typeof value === "object") {
    const result: Record<string, JsonValue> = {};
    for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
      const normalized = normalizeKey(key);
      if (FORBIDDEN_KEYS.has(normalized)) {
        continue;
      }
      const clean = sanitizeAuditValue(raw);
      if (clean === undefined) {
        continue;
      }
      result[key] = SENSITIVE_KEYS.has(normalized) && typeof clean === "string"
        ? maskIdentifier(clean)
        : clean;
    }
    return result;
  }
  return undefined;
}

/**
 * Registra un evento en la misma transacción del cambio (`tx`).
 * Nunca almacena contraseñas ni tokens; enmascara identificaciones y otros
 * datos sensibles de `previousValues`.
 */
export async function record(
  input: AuditRecordInput,
  tx?: DbExecutor,
): Promise<void> {
  const executor = tx ?? getDb();
  const detail = sanitizeAuditValue(input.detail ?? {});
  const previousValues = sanitizeAuditValue(input.previousValues ?? {});

  await executor.insert(auditEvent).values({
    operation: input.operation,
    userId: input.userId ?? null,
    entity: input.entity ?? null,
    entityId: input.entityId ?? null,
    detail: typeof detail === "object" && detail !== null && !Array.isArray(detail)
      ? detail
      : {},
    previousValues:
      typeof previousValues === "object" &&
      previousValues !== null &&
      !Array.isArray(previousValues)
        ? previousValues
        : {},
  });
}
