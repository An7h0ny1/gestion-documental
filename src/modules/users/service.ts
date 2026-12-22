import { hashPassword } from "better-auth/crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getDb, type DbExecutor } from "@/db/client";
import { account } from "@/db/schema/auth";
import { appUser, role, userRole } from "@/db/schema/security";
import { record } from "@/modules/audit/record";
import { revokeUserSessions } from "@/modules/auth/session";
import { DomainError } from "@/modules/auth/permissions";
import type { AppRole } from "@/modules/auth/permissions";
import type { CreateUserInput, SetRolesInput } from "./validation";
import type { ReactivateUserInput } from "./validation";
import type { ChangePasswordInput } from "./validation";

const ADMIN_PROTECTION_LOCK = "gestion_documental_admin_protection";

async function acquireAdminProtectionLock(tx: DbExecutor): Promise<void> {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${ADMIN_PROTECTION_LOCK}))`);
}

export type UserListItem = {
  id: number;
  name: string;
  email: string;
  username: string | null;
  status: "ACTIVE" | "INACTIVE";
  roles: AppRole[];
};

export async function listUsers(): Promise<UserListItem[]> {
  const db = getDb();
  const [users, assignments] = await Promise.all([
    db
      .select({
        id: appUser.id,
        name: appUser.name,
        email: appUser.email,
        username: appUser.username,
        status: appUser.status,
      })
      .from(appUser)
      .orderBy(appUser.id),
    db
      .select({ userId: userRole.userId, roleName: role.name })
      .from(userRole)
      .innerJoin(role, eq(userRole.roleId, role.id)),
  ]);

  const rolesByUser = new Map<number, AppRole[]>();
  for (const assignment of assignments) {
    const list = rolesByUser.get(assignment.userId) ?? [];
    list.push(assignment.roleName as AppRole);
    rolesByUser.set(assignment.userId, list);
  }

  return users.map((user) => ({
    ...user,
    roles: rolesByUser.get(user.id) ?? [],
  }));
}

/** Asegura que los roles solicitados existan en la tabla `role`. */
export async function ensureRoles(
  names: readonly string[],
  tx?: DbExecutor,
): Promise<Map<string, number>> {
  const executor = tx ?? getDb();
  const unique = [...new Set(names)];
  if (unique.length === 0) return new Map();

  await executor
    .insert(role)
    .values(unique.map((name) => ({ name })))
    .onConflictDoNothing({ target: role.name });

  const rows = await executor
    .select({ id: role.id, name: role.name })
    .from(role)
    .where(inArray(role.name, unique));

  return new Map(rows.map((row) => [row.name, row.id]));
}

async function currentRoleNames(userId: number, tx: DbExecutor): Promise<string[]> {
  const rows = await tx
    .select({ name: role.name })
    .from(userRole)
    .innerJoin(role, eq(userRole.roleId, role.id))
    .where(eq(userRole.userId, userId));
  return rows.map((row) => row.name);
}

async function replaceUserRoles(
  userId: number,
  nextRoles: readonly AppRole[],
  actorId: number,
  tx: DbExecutor,
): Promise<void> {
  const previous = await currentRoleNames(userId, tx);
  const rolesByName = await ensureRoles(nextRoles, tx);
  const previousSet = new Set(previous);
  const nextSet = new Set<string>(nextRoles);

  const toRemove = previous.filter((name) => !nextSet.has(name));
  if (toRemove.length > 0) {
    const removeIds = toRemove
      .map((name) => rolesByName.get(name))
      .filter((id): id is number => id !== undefined);
    if (removeIds.length === 0) {
      await tx.delete(userRole).where(eq(userRole.userId, userId));
    } else {
      await tx
        .delete(userRole)
        .where(
          and(eq(userRole.userId, userId), inArray(userRole.roleId, removeIds)),
        );
    }
  }

  const toAdd = nextRoles.filter((name) => !previousSet.has(name));
  if (toAdd.length > 0) {
    await tx.insert(userRole).values(
      toAdd.map((name) => ({
        userId,
        roleId: rolesByName.get(name) as number,
      })),
    );
  }

  if (toRemove.length > 0 || toAdd.length > 0) {
    await record(
      {
        operation: "ROLE_CHANGE",
        userId: actorId,
        entity: "app_user",
        entityId: userId,
        detail: { roles: [...nextRoles] },
        previousValues: { roles: previous },
      },
      tx,
    );
  }
}

/**
 * Crea una cuenta interna con contraseña hasheada por Better Auth y roles.
 * La contraseña nunca se escribe en audit_event ni en logs.
 */
export async function createUser(input: CreateUserInput): Promise<UserListItem> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existingEmail] = await tx
      .select({ id: appUser.id })
      .from(appUser)
      .where(eq(appUser.email, input.email))
      .limit(1);

    if (existingEmail) {
      throw new DomainError(409, "Ya existe una cuenta con ese correo electrónico.");
    }

    if (input.username) {
      const [existingUsername] = await tx
        .select({ id: appUser.id })
        .from(appUser)
        .where(eq(appUser.username, input.username))
        .limit(1);
      if (existingUsername) {
        throw new DomainError(409, "Ya existe una cuenta con ese nombre de usuario.");
      }
    }

    const rolesByName = await ensureRoles(input.roles, tx);
    const passwordHash = await hashPassword(input.password);

    const [created] = await tx
      .insert(appUser)
      .values({
        name: input.name,
        email: input.email,
        username: input.username,
        status: "ACTIVE",
      })
      .returning({
        id: appUser.id,
        name: appUser.name,
        email: appUser.email,
        username: appUser.username,
        status: appUser.status,
      });

    await tx.insert(account).values({
      userId: created.id,
      accountId: String(created.id),
      providerId: "credential",
      password: passwordHash,
    });

    const roleIds = [...new Set(input.roles)].map((name) => rolesByName.get(name));
    await tx.insert(userRole).values(
      roleIds.map((roleId) => ({
        userId: created.id,
        roleId: roleId as number,
      })),
    );

    await record(
      {
        operation: "CREATE",
        userId: created.id,
        entity: "app_user",
        entityId: created.id,
        detail: { roles: [...new Set(input.roles)] },
      },
      tx,
    );

    return { ...created, roles: [...new Set(input.roles)] as AppRole[] };
  });
}

/** Desactiva la cuenta y revoca todas sus sesiones en la misma transacción. */
export async function deactivateUser(userId: number, actorId: number): Promise<void> {
  const db = getDb();

  await db.transaction(async (tx) => {
    await acquireAdminProtectionLock(tx);
    const [target] = await tx
      .select({ id: appUser.id, status: appUser.status })
      .from(appUser)
      .where(eq(appUser.id, userId))
      .for("update")
      .limit(1);

    if (!target) {
      throw new DomainError(404, "Usuario no encontrado.");
    }
    if (target.status === "INACTIVE") {
      return;
    }

    const [targetAdmin] = await tx
      .select({ roleName: role.name })
      .from(userRole)
      .innerJoin(role, eq(userRole.roleId, role.id))
      .where(and(eq(userRole.userId, userId), eq(role.name, "Admin")))
      .limit(1);

    if (targetAdmin) {
      const [adminCount] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(userRole)
        .innerJoin(role, eq(userRole.roleId, role.id))
        .innerJoin(appUser, eq(userRole.userId, appUser.id))
        .where(and(eq(role.name, "Admin"), eq(appUser.status, "ACTIVE")));

      if (Number(adminCount?.total ?? 0) <= 1) {
        throw new DomainError(409, "No se puede desactivar al último administrador.");
      }
    }

    await tx
      .update(appUser)
      .set({ status: "INACTIVE", updatedAt: new Date() })
      .where(eq(appUser.id, userId));

    await revokeUserSessions(userId, tx);

    await record(
      {
        operation: "DEACTIVATE",
        userId: actorId,
        entity: "app_user",
        entityId: userId,
        previousValues: { status: target.status },
      },
      tx,
    );
  });
}

/** Reemplaza el conjunto de roles de un usuario, protegiendo al último Admin. */
export async function setUserRoles(
  userId: number,
  input: SetRolesInput,
  actorId: number,
): Promise<AppRole[]> {
  const db = getDb();
  const nextRoles = [...new Set(input.roles)];

  return db.transaction(async (tx) => {
    await acquireAdminProtectionLock(tx);
    const [target] = await tx
      .select({ id: appUser.id, status: appUser.status })
      .from(appUser)
      .where(eq(appUser.id, userId))
      .for("update")
      .limit(1);

    if (!target) {
      throw new DomainError(404, "Usuario no encontrado.");
    }

    const previous = await currentRoleNames(userId, tx);
    const removingAdmin = previous.includes("Admin") && !nextRoles.includes("Admin");

    if (removingAdmin) {
      const [adminCount] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(userRole)
        .innerJoin(role, eq(userRole.roleId, role.id))
        .innerJoin(appUser, eq(userRole.userId, appUser.id))
        .where(and(eq(role.name, "Admin"), eq(appUser.status, "ACTIVE")));

      if (Number(adminCount?.total ?? 0) <= 1) {
        throw new DomainError(409, "No se puede quitar el rol Admin al último administrador.");
      }
    }

    await replaceUserRoles(userId, nextRoles, actorId, tx);

    return nextRoles as AppRole[];
  });
}

/** Reactiva una cuenta conservando su id e historial. */
export async function reactivateUser(
  userId: number,
  input: ReactivateUserInput,
  actorId: number,
): Promise<AppRole[]> {
  const db = getDb();

  return db.transaction(async (tx) => {
    await acquireAdminProtectionLock(tx);
    const [target] = await tx
      .select({ id: appUser.id, status: appUser.status })
      .from(appUser)
      .where(eq(appUser.id, userId))
      .for("update")
      .limit(1);

    if (!target) {
      throw new DomainError(404, "Usuario no encontrado.");
    }
    if (target.status === "ACTIVE") {
      throw new DomainError(409, "La cuenta ya está activa.");
    }

    await replaceUserRoles(userId, input.roles, actorId, tx);

    const temporaryPassword = input.temporaryPassword;
    if (temporaryPassword) {
      const passwordHash = await hashPassword(temporaryPassword);
      const updated = await tx
        .update(account)
        .set({ password: passwordHash, updatedAt: new Date() })
        .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
        .returning({ id: account.id });

      if (updated.length === 0) {
        throw new DomainError(409, "La cuenta no tiene credenciales de contraseña.");
      }
    }

    await tx
      .update(appUser)
      .set({
        status: "ACTIVE",
        mustChangePassword: temporaryPassword !== undefined,
        updatedAt: new Date(),
      })
      .where(eq(appUser.id, userId));

    await record(
      {
        operation: "UPDATE",
        userId: actorId,
        entity: "app_user",
        entityId: userId,
        detail: {
          reason: input.reason,
          roles: [...input.roles],
          temporary_password_assigned: temporaryPassword !== undefined,
        },
        previousValues: { status: target.status },
      },
      tx,
    );

    return [...input.roles];
  });
}

/** Sustituye una contraseña temporal y elimina el requisito de cambio. */
export async function changeTemporaryPassword(
  userId: number,
  input: ChangePasswordInput,
): Promise<void> {
  const db = getDb();

  await db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        status: appUser.status,
        mustChangePassword: appUser.mustChangePassword,
      })
      .from(appUser)
      .where(eq(appUser.id, userId))
      .for("update")
      .limit(1);

    if (!target || target.status !== "ACTIVE" || !target.mustChangePassword) {
      throw new DomainError(409, "No se requiere cambiar la contraseña para esta cuenta.");
    }

    const passwordHash = await hashPassword(input.password);
    const updated = await tx
      .update(account)
      .set({ password: passwordHash, updatedAt: new Date() })
      .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
      .returning({ id: account.id });

    if (updated.length === 0) {
      throw new DomainError(409, "La cuenta no tiene credenciales de contraseña.");
    }

    await tx
      .update(appUser)
      .set({ mustChangePassword: false, updatedAt: new Date() })
      .where(eq(appUser.id, userId));

    await record(
      {
        operation: "UPDATE",
        userId,
        entity: "app_user",
        entityId: userId,
        detail: { password_changed: true },
      },
      tx,
    );
  });
}
