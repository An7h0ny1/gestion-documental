import { NextRequest } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import type { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GET as adminAuditGet } from "@/app/api/admin/audit/route";
import { GET as adminUsersGet, POST as adminUsersPost } from "@/app/api/admin/users/route";
import { POST as deactivatePost } from "@/app/api/admin/users/[id]/deactivate/route";
import { POST as reactivatePost } from "@/app/api/admin/users/[id]/reactivate/route";
import { POST as rolesPost } from "@/app/api/admin/users/[id]/roles/route";
import { POST as changePasswordPost } from "@/app/api/change-password/route";
import { GET as fileOpenGet } from "@/app/api/files/[id]/open/route";
import { POST as loginPost } from "@/app/api/login/route";
import { GET as identificationGet } from "@/app/api/records/[id]/identification/route";
import { POST as verifyPost } from "@/app/api/records/[id]/verify/route";
import { PATCH as recordPatch } from "@/app/api/records/[id]/route";
import { POST as recordPost } from "@/app/api/records/route";
import { GET as searchGet } from "@/app/api/records/search/route";
import { closeDb, getDb } from "@/db/client";
import { session as authSession } from "@/db/schema/auth";
import { appUser, auditEvent, role, userRole } from "@/db/schema/security";
import { auth } from "@/modules/auth/config";
import { hmacEmail } from "@/lib/hmac";
import {
  PERMISSION_ACTIONS,
  PERMISSION_MATRIX,
  ROLES,
  type AppRole,
  type PermissionAction,
} from "@/modules/auth/permissions";
import { getSessionContext } from "@/modules/auth/session";
import { createUser, deactivateUser, setUserRoles } from "@/modules/users/service";
import { getTestDatabaseUrl, resetTestDatabase } from "./test-db";

const PASSWORD = "Ficticio-2026-Clave-Segura";
const BASE_URL = "http://localhost:3000";

type RouteCase = {
  method: "GET" | "POST" | "PATCH";
  path: string;
  handler: (request: NextRequest) => Promise<Response>;
};

const ROUTES: Record<PermissionAction, RouteCase> = {
  SEARCH_VIEW: {
    method: "GET",
    path: "/api/records/search",
    handler: (request) => searchGet(request),
  },
  FILE_OPEN: {
    method: "GET",
    path: "/api/files/1/open",
    handler: (request) => fileOpenGet(request),
  },
  VIEW_PROTECTED: {
    method: "GET",
    path: "/api/records/1/identification",
    handler: (request) => identificationGet(request),
  },
  CREATE_EDIT: {
    method: "POST",
    path: "/api/records",
    handler: (request) => recordPost(request),
  },
  VERIFY: {
    method: "POST",
    path: "/api/records/1/verify",
    handler: (request) => verifyPost(request),
  },
  MANAGE_USERS: {
    method: "GET",
    path: "/api/admin/users",
    handler: (request) => adminUsersGet(request),
  },
  VIEW_AUDIT: {
    method: "GET",
    path: "/api/admin/audit",
    handler: (request) => adminAuditGet(request),
  },
};

const ADDITIONAL_ROUTES: RouteCase[] = [
  {
    method: "PATCH",
    path: "/api/records/1",
    handler: (request) => recordPatch(request),
  },
  {
    method: "POST",
    path: "/api/admin/users",
    handler: (request) => adminUsersPost(request),
  },
  {
    method: "POST",
    path: "/api/admin/users/1/deactivate",
    handler: (request) => deactivatePost(request, { params: Promise.resolve({ id: "1" }) }),
  },
  {
    method: "POST",
    path: "/api/admin/users/1/roles",
    handler: (request) => rolesPost(request, { params: Promise.resolve({ id: "1" }) }),
  },
  {
    method: "POST",
    path: "/api/admin/users/1/reactivate",
    handler: (request) => reactivatePost(request, { params: Promise.resolve({ id: "1" }) }),
  },
];

let pool: Pool;
const tokens = new Map<AppRole, string>();
const users = new Map<AppRole, { id: number; email: string }>();

function makeRequest(
  route: RouteCase,
  cookieToken?: string,
  extraHeaders: Record<string, string> = {},
): NextRequest {
  const headers: Record<string, string> = { ...extraHeaders };
  if (cookieToken) {
    headers.cookie = `documental.session_token=${cookieToken}`;
  }
  if (route.method !== "GET") {
    headers["content-type"] = "application/json";
  }
  return new NextRequest(`${BASE_URL}${route.path}`, {
    method: route.method,
    headers,
    body: route.method === "GET" ? undefined : "{}",
  });
}

async function signIn(
  email: string,
  ip = "203.0.113.10",
  password = PASSWORD,
): Promise<string | null> {
  const response = await auth.api.signInEmail({
    body: { email, password },
    asResponse: true,
    headers: new Headers({
      host: "localhost:3000",
      "x-forwarded-for": ip,
    }),
  });
  const setCookie = response.headers.get("set-cookie") ?? "";
  const match = /documental\.session_token=([^;]+)/.exec(setCookie);
  return match?.[1] ?? null;
}

function cookieToken(response: Response): string | null {
  const setCookie = response.headers.get("set-cookie") ?? "";
  return /documental\.session_token=([^;]+)/.exec(setCookie)?.[1] ?? null;
}

async function createFictitiousUser(
  roleName: AppRole,
  suffix: string,
): Promise<{ id: number; email: string }> {
  const email = `ficticio.${suffix}@universidad.test`;
  const created = await createUser({
    name: `FICTICIO ${roleName} ${suffix}`,
    email,
    username: `fic_${suffix}`,
    password: PASSWORD,
    passwordConfirm: PASSWORD,
    roles: [roleName],
  });
  return { id: created.id, email };
}

describe("Fase 3: autenticación, permisos y auditoría", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = getTestDatabaseUrl();
    process.env.APP_URL = BASE_URL;
    process.env.AUDIT_HMAC_SECRET = "test-audit-hmac-secret-0123456789abcdef";
    const { resetEnvCache } = await import("@/lib/env");
    resetEnvCache();
    pool = await resetTestDatabase();

    for (const roleName of ROLES) {
      const created = await createFictitiousUser(roleName, roleName.toLowerCase());
      users.set(roleName, created);
      const token = await signIn(created.email);
      if (!token) throw new Error(`No se obtuvo sesión para ${roleName}`);
      tokens.set(roleName, token);
    }
  }, 60_000);

  afterAll(async () => {
    await closeDb();
    await pool?.end();
  });

  it("sin sesión, toda ruta protegida responde 401", async () => {
    const allRoutes = [...Object.values(ROUTES), ...ADDITIONAL_ROUTES];
    for (const route of allRoutes) {
      const response = await route.handler(makeRequest(route));
      expect(response.status, `${route.method} ${route.path}`).toBe(401);
    }

    const { proxy } = await import("@/proxy");
    const apiProbe = await proxy(new NextRequest(`${BASE_URL}/api/records/search`));
    expect(apiProbe.status).toBe(401);
    const pageProbe = await proxy(new NextRequest(`${BASE_URL}/admin/users`));
    expect(pageProbe.status).toBe(307);
    expect(pageProbe.headers.get("location")).toContain("/login");
  });

  it("cada una de las 16 celdas 'No' obtiene 403 llamando al servidor", async () => {
    let checked = 0;
    for (const action of PERMISSION_ACTIONS) {
      const route = ROUTES[action];
      for (const roleName of ROLES) {
        if (PERMISSION_MATRIX[action].includes(roleName)) continue;
        const response = await route.handler(makeRequest(route, tokens.get(roleName)));
        expect(response.status, `${action} / ${roleName}`).toBe(403);
        checked++;
      }
    }
    expect(checked).toBe(16);
  });

  it("los roles permitidos no reciben 401 ni 403", async () => {
    for (const action of PERMISSION_ACTIONS) {
      const route = ROUTES[action];
      for (const roleName of PERMISSION_MATRIX[action]) {
        const response = await route.handler(makeRequest(route, tokens.get(roleName)));
        expect([200, 201, 501], `${action} / ${roleName}`).toContain(response.status);
      }
    }
  });

  it("un intento de modificar audit_event por SQL falla", async () => {
    const client = await pool.connect();
    try {
      await expect(client.query("UPDATE audit_event SET operation = 'CREATE'")).rejects.toThrow(
        /solo insercion/,
      );
      await expect(client.query("DELETE FROM audit_event")).rejects.toThrow(/solo insercion/);
    } finally {
      client.release();
    }
  });

  it("desactivar un usuario revoca sus sesiones al instante", async () => {
    const target = await createFictitiousUser("Consulta", "desactivar");
    const token = await signIn(target.email);
    expect(token).toBeTruthy();

    const before = await searchGet(makeRequest(ROUTES.SEARCH_VIEW, token ?? undefined));
    expect(before.status).toBe(501);

    const admin = users.get("Admin");
    expect(admin).toBeDefined();
    await deactivateUser(target.id, admin!.id);

    const after = await searchGet(makeRequest(ROUTES.SEARCH_VIEW, token ?? undefined));
    expect(after.status).toBe(401);

    const loginResponse = await loginPost(
      new NextRequest(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.55",
        },
        body: JSON.stringify({ email: target.email, password: PASSWORD }),
      }),
    );
    expect(loginResponse.status).toBe(401);
  });

  it("solo Admin reactiva, exige contraseña temporal y deja viejas sesiones inválidas", async () => {
    const target = await createFictitiousUser("Consulta", "reactivar");
    const oldToken = await signIn(target.email);
    expect(oldToken).toBeTruthy();

    const admin = users.get("Admin");
    expect(admin).toBeDefined();

    const validBody = {
      reason: "Se confirmó la identidad y se restableció el acceso.",
      roles: ["Consulta"],
      deactivationBySecurity: true,
      temporaryPassword: "Temporal-Reactiva-2026",
      temporaryPasswordConfirm: "Temporal-Reactiva-2026",
    };

    const forbidden = await reactivatePost(
      new NextRequest(`${BASE_URL}/api/admin/users/${target.id}/reactivate`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `documental.session_token=${tokens.get("Consulta")}`,
        },
        body: JSON.stringify(validBody),
      }),
      { params: Promise.resolve({ id: String(target.id) }) },
    );
    expect(forbidden.status).toBe(403);

    await deactivateUser(target.id, admin!.id);
    const inactiveLogin = await loginPost(
      new NextRequest(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.56",
        },
        body: JSON.stringify({ email: target.email, password: PASSWORD }),
      }),
    );
    expect(inactiveLogin.status).toBe(401);

    const reactivated = await reactivatePost(
      new NextRequest(`${BASE_URL}/api/admin/users/${target.id}/reactivate`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `documental.session_token=${tokens.get("Admin")}`,
        },
        body: JSON.stringify(validBody),
      }),
      { params: Promise.resolve({ id: String(target.id) }) },
    );
    expect(reactivated.status).toBe(200);

    const temporaryLogin = await loginPost(
      new NextRequest(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "203.0.113.57",
        },
        body: JSON.stringify({
          email: target.email,
          password: validBody.temporaryPassword,
        }),
      }),
    );
    expect(temporaryLogin.status).toBe(200);
    expect(temporaryLogin.headers.get("x-password-change-required")).toBe("true");
    const newToken = cookieToken(temporaryLogin);
    expect(newToken).toBeTruthy();

    const oldSession = await searchGet(makeRequest(ROUTES.SEARCH_VIEW, oldToken ?? undefined));
    expect(oldSession.status).toBe(401);

    const changed = await changePasswordPost(
      new NextRequest(`${BASE_URL}/api/change-password`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: `documental.session_token=${newToken}`,
        },
        body: JSON.stringify({
          password: "Nueva-Contrasena-2026",
          passwordConfirm: "Nueva-Contrasena-2026",
        }),
      }),
    );
    expect(changed.status).toBe(200);

    const afterChange = await searchGet(makeRequest(ROUTES.SEARCH_VIEW, newToken ?? undefined));
    expect(afterChange.status).toBe(501);
  });

  it("no se puede quitar el rol Admin al último administrador", async () => {
    const admin = users.get("Admin");
    expect(admin).toBeDefined();
    await expect(setUserRoles(admin!.id, { roles: ["Consulta"] }, admin!.id)).rejects.toThrow(
      /último administrador/,
    );
  });

  it("permite asignar Admin a una cuenta que no lo tenía", async () => {
    const target = await createFictitiousUser("Consulta", "asignar-admin");
    const admin = users.get("Admin");
    expect(admin).toBeDefined();

    await expect(
      setUserRoles(target.id, { roles: ["Consulta", "Admin"] }, admin!.id),
    ).resolves.toEqual(["Consulta", "Admin"]);

    const assigned = await getDb()
      .select({ roleName: role.name })
      .from(userRole)
      .innerJoin(role, eq(userRole.roleId, role.id))
      .where(eq(userRole.userId, target.id));
    expect(assigned.map((entry) => entry.roleName).sort()).toEqual(["Admin", "Consulta"]);
  });

  it("un cambio de rol surte efecto en la siguiente petición y se audita", async () => {
    const target = await createFictitiousUser("Consulta", "rol-inmediato");
    const token = await signIn(target.email);
    expect(token).toBeTruthy();

    const admin = users.get("Admin");
    expect(admin).toBeDefined();
    await setUserRoles(target.id, { roles: [] }, admin!.id);

    const after = await searchGet(makeRequest(ROUTES.SEARCH_VIEW, token ?? undefined));
    expect(after.status).toBe(403);

    const audit = await getDb()
      .select({ operation: auditEvent.operation })
      .from(auditEvent)
      .where(and(eq(auditEvent.operation, "ROLE_CHANGE"), eq(auditEvent.entityId, target.id)))
      .orderBy(auditEvent.id);
    expect(audit.length).toBeGreaterThan(0);
  });

  it("la protección del último Admin resiste operaciones concurrentes", async () => {
    const initialAdmin = users.get("Admin");
    expect(initialAdmin).toBeDefined();
    const adminA = await createFictitiousUser("Admin", "concurrent_a");
    const adminB = await createFictitiousUser("Admin", "concurrent_b");

    const activeAdmins = await getDb()
      .select({ id: appUser.id })
      .from(userRole)
      .innerJoin(role, eq(userRole.roleId, role.id))
      .innerJoin(appUser, eq(userRole.userId, appUser.id))
      .where(and(eq(role.name, "Admin"), eq(appUser.status, "ACTIVE")));
    const otherAdminIds = activeAdmins
      .map((entry) => entry.id)
      .filter((id) => id !== adminA.id && id !== adminB.id);

    await getDb()
      .update(appUser)
      .set({ status: "INACTIVE" })
      .where(eq(appUser.id, initialAdmin!.id));
    for (const id of otherAdminIds) {
      await getDb().update(appUser).set({ status: "INACTIVE" }).where(eq(appUser.id, id));
    }

    try {
      const results = await Promise.allSettled([
        setUserRoles(adminA.id, { roles: [] }, adminA.id),
        deactivateUser(adminB.id, adminA.id),
      ]);
      expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
      expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);

      const [remaining] = await getDb()
        .select({ total: sql<number>`count(*)::int` })
        .from(userRole)
        .innerJoin(role, eq(userRole.roleId, role.id))
        .innerJoin(appUser, eq(userRole.userId, appUser.id))
        .where(and(eq(role.name, "Admin"), eq(appUser.status, "ACTIVE")));
      expect(Number(remaining?.total ?? 0)).toBeGreaterThanOrEqual(1);
    } finally {
      await getDb()
        .update(appUser)
        .set({ status: "ACTIVE" })
        .where(eq(appUser.id, initialAdmin!.id));
      for (const id of otherAdminIds) {
        await getDb().update(appUser).set({ status: "ACTIVE" }).where(eq(appUser.id, id));
      }
    }
  });

  it("la desactivación también protege al último administrador", async () => {
    const initialAdmin = users.get("Admin");
    expect(initialAdmin).toBeDefined();

    const activeAdmins = await getDb()
      .select({ id: appUser.id })
      .from(userRole)
      .innerJoin(role, eq(userRole.roleId, role.id))
      .innerJoin(appUser, eq(userRole.userId, appUser.id))
      .where(and(eq(role.name, "Admin"), eq(appUser.status, "ACTIVE")));
    const others = activeAdmins.map((entry) => entry.id).filter((id) => id !== initialAdmin!.id);

    try {
      for (const id of others) {
        await getDb().update(appUser).set({ status: "INACTIVE" }).where(eq(appUser.id, id));
      }
      await expect(deactivateUser(initialAdmin!.id, initialAdmin!.id)).rejects.toThrow(
        /último administrador/,
      );
    } finally {
      for (const id of others) {
        await getDb().update(appUser).set({ status: "ACTIVE" }).where(eq(appUser.id, id));
      }
    }
  });

  it("cuenta fallos desde audit_event con HMAC y responde 429 en el umbral", async () => {
    const email = "ficticio.limite@universidad.test";
    const ip = "198.51.100.77";
    for (let attempt = 0; attempt < 5; attempt++) {
      const response = await loginPost(
        new NextRequest(`${BASE_URL}/api/login`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({ email, password: "Clave-Incorrecta-2026" }),
        }),
      );
      expect(response.status).toBe(401);
    }

    const limited = await loginPost(
      new NextRequest(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
        },
        body: JSON.stringify({ email, password: PASSWORD }),
      }),
    );
    expect(limited.status).toBe(429);

    const failures = await getDb()
      .select({ detail: auditEvent.detail })
      .from(auditEvent)
      .where(
        sql`${auditEvent.operation} = 'LOGIN_FAILED'
          AND ${auditEvent.detail} ->> 'email_hmac' = ${hmacEmail(email)}`,
      );

    expect(failures.length).toBe(6);
    for (const failure of failures) {
      const detail = JSON.stringify(failure.detail);
      expect(detail).toContain("email_hmac");
      expect(detail).toContain("ip_hmac");
      expect(detail).not.toContain(email);
      expect(detail).not.toContain("Clave-Incorrecta-2026");
      expect(detail).not.toContain(PASSWORD);
    }
  });

  it("bloquea por IP tras 20 fallos aunque sean correos distintos", async () => {
    const ip = "198.51.100.99";
    for (let attempt = 0; attempt < 20; attempt++) {
      const response = await loginPost(
        new NextRequest(`${BASE_URL}/api/login`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": ip,
          },
          body: JSON.stringify({
            email: `ficticio.ip${attempt}@universidad.test`,
            password: "Clave-Incorrecta-2026",
          }),
        }),
      );
      expect(response.status).toBe(401);
    }

    const response = await loginPost(
      new NextRequest(`${BASE_URL}/api/login`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": ip,
        },
        body: JSON.stringify({
          email: "ficticio.otro@universidad.test",
          password: PASSWORD,
        }),
      }),
    );
    expect(response.status).toBe(429);
  });

  it("cierra la sesión al superar el máximo absoluto de 8 horas", async () => {
    const admin = users.get("Admin");
    const token = tokens.get("Admin");
    expect(admin && token).toBeTruthy();

    const context = await getSessionContext(
      new Headers({ cookie: `documental.session_token=${token}` }),
    );
    expect(context?.userId).toBe(admin!.id);

    await getDb()
      .update(authSession)
      .set({ createdAt: new Date(Date.now() - 9 * 60 * 60 * 1000) })
      .where(eq(authSession.id, context!.sessionId));

    const response = await adminAuditGet(makeRequest(ROUTES.VIEW_AUDIT, token));
    expect(response.status).toBe(401);
  });

  it("renueva la sesión deslizante cuando se acerca la expiración", async () => {
    const user = await createFictitiousUser("Consulta", "deslizante");
    const token = await signIn(user.email);
    expect(token).toBeTruthy();

    const context = await getSessionContext(
      new Headers({ cookie: `documental.session_token=${token}` }),
    );
    expect(context?.userId).toBe(user.id);

    const nearExpiry = new Date(Date.now() + 60 * 1000);
    await getDb()
      .update(authSession)
      .set({ expiresAt: nearExpiry })
      .where(eq(authSession.id, context!.sessionId));

    const afterRefresh = await getSessionContext(
      new Headers({ cookie: `documental.session_token=${token}` }),
    );
    expect(afterRefresh?.userId).toBe(user.id);

    const [refreshed] = await getDb()
      .select({ expiresAt: authSession.expiresAt })
      .from(authSession)
      .where(eq(authSession.id, context!.sessionId))
      .limit(1);

    expect(refreshed!.expiresAt.getTime()).toBeGreaterThan(nearExpiry.getTime());
  });

  it("no guarda contraseñas ni identificaciones en audit_event", async () => {
    const [matches] = await getDb()
      .select({ total: sql<number>`count(*)::int` })
      .from(auditEvent)
      .where(
        sql`${auditEvent.detail}::text ILIKE '%Ficticio-2026%' OR ${auditEvent.previousValues}::text ILIKE '%Ficticio-2026%'`,
      );
    expect(Number(matches?.total ?? 0)).toBe(0);
  });
});
