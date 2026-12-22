import { NextResponse } from "next/server";
import { getSessionContext, type SessionContext } from "./session";

export const ROLES = ["Consulta", "Registro", "Validador", "Admin"] as const;
export type AppRole = (typeof ROLES)[number];

export const PERMISSION_ACTIONS = [
  "SEARCH_VIEW",
  "FILE_OPEN",
  "VIEW_PROTECTED",
  "CREATE_EDIT",
  "VERIFY",
  "MANAGE_USERS",
  "VIEW_AUDIT",
] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const PERMISSION_MATRIX: Record<PermissionAction, readonly AppRole[]> = {
  SEARCH_VIEW: ["Consulta", "Registro", "Validador"],
  FILE_OPEN: ["Consulta", "Registro", "Validador"],
  VIEW_PROTECTED: ["Registro", "Validador"],
  CREATE_EDIT: ["Registro"],
  VERIFY: ["Validador"],
  MANAGE_USERS: ["Admin"],
  VIEW_AUDIT: ["Admin"],
};

/** Un usuario con varios roles obtiene la unión de permisos. */
export function hasPermission(userRoles: readonly string[], action: PermissionAction): boolean {
  const allowed = PERMISSION_MATRIX[action];
  return userRoles.some((name) => (allowed as readonly string[]).includes(name));
}

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export class DomainError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export async function requireSession(headersOverride?: Headers): Promise<SessionContext> {
  const context = await getSessionContext(headersOverride);
  if (!context) {
    throw new AuthError(401, "Inicie sesión para continuar.");
  }
  if (context.mustChangePassword) {
    throw new AuthError(403, "Debe cambiar la contraseña temporal.");
  }
  return context;
}

/**
 * Comprueba sesión y permisos en el servidor para TODA acción y ruta.
 * Sin sesión -> 401; con sesión sin permiso -> 403.
 */
export async function requirePermission(
  action: PermissionAction,
  headersOverride?: Headers,
): Promise<SessionContext> {
  const context = await requireSession(headersOverride);
  if (!hasPermission(context.roles, action)) {
    throw new AuthError(403, "No cuenta con permiso para esta operación.");
  }
  return context;
}

/** Respuesta genérica sin exponer detalles internos ni datos sensibles. */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof AuthError || error instanceof DomainError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
}
