"use client";

import { useState, type FormEvent } from "react";
import type { AppRole } from "@/modules/auth/permissions";
import type { UserListItem } from "@/modules/users/service";

const ALL_ROLES: AppRole[] = ["Consulta", "Registro", "Validador", "Admin"];

type PendingAction =
  | { type: "deactivate"; user: UserListItem }
  | { type: "remove-admin"; user: UserListItem; roles: AppRole[] }
  | { type: "no-roles"; user: UserListItem; roles: AppRole[] }
  | null;

type RoleDialogState = { user: UserListItem; roles: AppRole[]; title: string } | null;
type ReactivateDialogState = { user: UserListItem } | null;

export function UsersClient({ initialUsers }: { initialUsers: UserListItem[] }) {
  const [users, setUsers] = useState<UserListItem[]>(initialUsers);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [roleDialog, setRoleDialog] = useState<RoleDialogState>(null);
  const [reactivateDialog, setReactivateDialog] = useState<ReactivateDialogState>(null);
  const [reactivationSecurity, setReactivationSecurity] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const [busy, setBusy] = useState(false);

  function showFeedback(text: string, error: boolean) {
    setMessage(text);
    setIsError(error);
  }

  async function apiRequest(url: string, init: RequestInit): Promise<boolean> {
    setBusy(true);
    try {
      const response = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...init.headers },
      });
      const body = (await response.json().catch(() => null)) as {
        error?: string;
        user?: UserListItem;
        roles?: AppRole[];
      } | null;
      if (!response.ok) {
        showFeedback(body?.error ?? "No se pudo completar la operación.", true);
        return false;
      }
      return true;
    } catch {
      showFeedback("No se pudo completar la operación.", true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const roles = form.getAll("roles").map(String) as AppRole[];
    const ok = await apiRequest("/api/admin/users", {
      method: "POST",
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        username: form.get("username"),
        password: form.get("password"),
        passwordConfirm: form.get("passwordConfirm"),
        roles,
      }),
    });
    if (!ok) return;
    const response = await fetch("/api/admin/users");
    if (response.ok) {
      const data = (await response.json()) as { users: UserListItem[] };
      setUsers(data.users);
    }
    setCreateOpen(false);
    event.currentTarget.reset();
    showFeedback("Usuario creado correctamente.", false);
  }

  async function onSaveRoles(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!roleDialog) return;
    const form = new FormData(event.currentTarget);
    const roles = form.getAll("manage-roles").map(String) as AppRole[];
    const removingAdmin = roleDialog.roles.includes("Admin") && !roles.includes("Admin");

    if (removingAdmin) {
      setPending({ type: "remove-admin", user: roleDialog.user, roles });
      setRoleDialog(null);
      return;
    }

    if (roles.length === 0 && roleDialog.roles.length > 0) {
      setPending({ type: "no-roles", user: roleDialog.user, roles });
      setRoleDialog(null);
      return;
    }

    const ok = await saveRoles(roleDialog.user, roles);
    if (!ok) return;
    setRoleDialog(null);
    showFeedback("Roles actualizados correctamente.", false);
  }

  async function saveRoles(user: UserListItem, roles: AppRole[]): Promise<boolean> {
    const ok = await apiRequest(`/api/admin/users/${user.id}/roles`, {
      method: "POST",
      body: JSON.stringify({ roles }),
    });
    if (!ok) return false;
    setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, roles } : item)));
    return true;
  }

  async function onConfirmPending() {
    if (!pending) return;
    if (pending.type === "deactivate") {
      const ok = await apiRequest(`/api/admin/users/${pending.user.id}/deactivate`, {
        method: "POST",
        body: "{}",
      });
      if (!ok) {
        setPending(null);
        return;
      }
      setUsers((current) =>
        current.map((user) =>
          user.id === pending.user.id ? { ...user, status: "INACTIVE" } : user,
        ),
      );
      showFeedback("Cuenta desactivada; sus sesiones fueron revocadas.", false);
    } else {
      const ok = await saveRoles(pending.user, pending.roles);
      if (!ok) {
        setPending(null);
        return;
      }
      showFeedback(
        pending.type === "remove-admin"
          ? "Rol Admin retirado correctamente."
          : "Roles retirados; la cuenta quedó sin permisos.",
        false,
      );
    }
    setPending(null);
  }

  function openRoleDialog(user: UserListItem) {
    setRoleDialog({ user, roles: user.roles, title: "Gestionar roles" });
  }

  async function onReactivate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reactivateDialog) return;
    const form = new FormData(event.currentTarget);
    const roles = form.getAll("reactivate-roles").map(String) as AppRole[];
    const reason = String(form.get("reason") ?? "").trim();
    const temporaryPassword = String(form.get("temporaryPassword") ?? "");
    const temporaryPasswordConfirm = String(form.get("temporaryPasswordConfirm") ?? "");

    if (reactivationSecurity && temporaryPassword.length === 0) {
      showFeedback("La contraseña temporal es obligatoria por seguridad.", true);
      return;
    }
    if (temporaryPassword && temporaryPassword !== temporaryPasswordConfirm) {
      showFeedback("Las contraseñas temporales no coinciden.", true);
      return;
    }

    const ok = await apiRequest(`/api/admin/users/${reactivateDialog.user.id}/reactivate`, {
      method: "POST",
      body: JSON.stringify({
        reason,
        roles,
        deactivationBySecurity: reactivationSecurity,
        temporaryPassword: temporaryPassword || undefined,
        temporaryPasswordConfirm: temporaryPasswordConfirm || undefined,
      }),
    });
    if (!ok) return;

    setUsers((current) =>
      current.map((user) =>
        user.id === reactivateDialog.user.id ? { ...user, status: "ACTIVE", roles } : user,
      ),
    );
    setReactivateDialog(null);
    setReactivationSecurity(false);
    showFeedback("Usuario reactivado correctamente.", false);
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg font-semibold text-light-on-surface">
            Administración de usuarios
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Gestión de cuentas internas, estados de acceso y asignación acumulativa de roles del
            sistema.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-gutter-sm self-start rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary sm:self-auto"
        >
          Crear usuario
        </button>
      </div>

      {message ? (
        <div
          role={isError ? "alert" : "status"}
          className={`flex items-start gap-gutter-sm rounded-md border px-gutter-md py-gutter-sm font-body text-body-sm shadow-sm ${
            isError
              ? "border-light-secondary bg-light-secondary-container text-light-on-secondary-container"
              : "border-light-primary bg-light-primary-container text-light-on-primary-container"
          }`}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current font-label text-label-sm font-semibold"
          >
            {isError ? "!" : "✓"}
          </span>
          <span className="font-semibold">{message}</span>
        </div>
      ) : null}

      <section aria-labelledby="roles-access-heading" className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-sm">
          <h2 id="roles-access-heading" className="font-headline text-headline-md font-semibold">
            Roles y acceso
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Roles disponibles: Consulta, Registro, Validador, Admin.
          </p>
        </div>

        <div
          role="status"
          className="flex items-start gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container px-gutter-md py-gutter-sm text-light-on-surface"
        >
          <span className="font-body text-body-sm">
            No se puede quitar el rol Admin al último administrador.
          </span>
        </div>

        <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-low">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead className="border-b border-light-outline-variant bg-light-surface-container">
              <tr>
                {["Nombre", "Correo electrónico", "Usuario", "Estado", "Roles", "Acciones"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-gutter-md py-gutter-sm font-label text-label-sm font-semibold uppercase text-light-on-surface-variant"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {users.map((user) => (
                <tr key={user.id} className="transition-colors hover:bg-light-surface-container/60">
                  <td className="px-gutter-md py-gutter-md font-body text-body-md">{user.name}</td>
                  <td className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant">
                    {user.email}
                  </td>
                  <td className="px-gutter-md py-gutter-md font-mono text-mono-sm">
                    {user.username ?? "No registrado"}
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <span
                      className={`inline-flex rounded-sm border px-gutter-sm py-gutter-xs font-label text-label-sm ${
                        user.status === "ACTIVE"
                          ? "border-light-primary/30 bg-light-primary-container text-light-on-primary-container"
                          : "border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant"
                      }`}
                    >
                      {user.status === "ACTIVE" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <div
                      className="flex min-w-[150px] flex-wrap gap-gutter-xs"
                      role="group"
                      aria-label={`Roles de ${user.name}`}
                    >
                      {user.roles.length > 0 ? (
                        user.roles.map((roleName) => (
                          <span
                            key={roleName}
                            className="inline-flex rounded-sm border border-light-primary/40 bg-light-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm font-semibold text-light-on-primary-container"
                          >
                            {roleName}
                          </span>
                        ))
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          Sin roles
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-gutter-md py-gutter-md">
                    <div className="flex flex-wrap items-center gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => openRoleDialog(user)}
                        className="rounded border border-light-primary/40 bg-light-primary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-primary-container hover:bg-light-primary hover:text-light-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        Gestionar roles
                      </button>
                      {user.status === "ACTIVE" ? (
                        <button
                          type="button"
                          onClick={() => setPending({ type: "deactivate", user })}
                          className="rounded border border-light-secondary/50 bg-light-secondary-container px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-secondary-container hover:bg-light-secondary hover:text-light-on-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                        >
                          Desactivar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReactivationSecurity(false);
                            setReactivateDialog({ user });
                          }}
                          className="rounded border border-light-primary bg-light-primary px-gutter-sm py-gutter-xs font-label text-label-sm text-light-on-primary hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                        >
                          Activar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-primary/50 p-gutter-md">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-md border border-light-outline-variant bg-light-surface-container-low p-0 text-light-on-surface shadow-xl"
          >
            <form onSubmit={onCreate} className="flex flex-col">
              <header className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
                <div>
                  <h2
                    id="create-user-title"
                    className="font-headline text-headline-md font-semibold"
                  >
                    Crear usuario
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Registre una nueva cuenta de acceso interno y asigne sus roles iniciales.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Cerrar diálogo"
                  className="rounded p-gutter-xs hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  ✕
                </button>
              </header>
              <div className="flex flex-col gap-gutter-md p-gutter-lg">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg font-semibold">Nombre</span>
                  <input
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    placeholder="Nombre y apellidos"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg font-semibold">Correo electrónico</span>
                  <input
                    name="email"
                    type="email"
                    required
                    placeholder="usuario@universidad.edu"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg font-semibold">Usuario (opcional)</span>
                  <input
                    name="username"
                    type="text"
                    placeholder="ej. jgarcia"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </label>
                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg font-semibold">Contraseña</span>
                    <input
                      name="password"
                      type="password"
                      minLength={12}
                      required
                      placeholder="Mínimo 12 caracteres"
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
                    />
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Mínimo 12 caracteres.
                    </span>
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg font-semibold">
                      Confirmar contraseña
                    </span>
                    <input
                      name="passwordConfirm"
                      type="password"
                      minLength={12}
                      required
                      placeholder="Repita la contraseña"
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
                    />
                  </label>
                </div>
                <div
                  role="group"
                  aria-labelledby="create-user-roles-title"
                  className="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container p-gutter-md"
                >
                  <h3
                    id="create-user-roles-title"
                    className="font-label text-label-lg font-semibold"
                  >
                    Roles iniciales
                  </h3>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    {ALL_ROLES.map((roleName) => (
                      <label
                        key={roleName}
                        className="inline-flex cursor-pointer items-center gap-gutter-sm font-body text-body-md"
                      >
                        <input type="checkbox" name="roles" value={roleName} />
                        {roleName}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <footer className="flex items-center justify-end gap-gutter-sm border-t border-light-outline-variant bg-light-surface-container px-gutter-lg py-gutter-md">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-secondary disabled:opacity-70"
                >
                  Guardar usuario
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}

      {roleDialog ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-primary/50 p-gutter-md">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-roles-title"
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-md border border-light-outline-variant bg-light-surface-container-low p-0 text-light-on-surface shadow-xl"
          >
            <form onSubmit={onSaveRoles} className="flex flex-col">
              <header className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
                <div>
                  <h2
                    id="manage-roles-title"
                    className="font-headline text-headline-md font-semibold"
                  >
                    {roleDialog.title} — {roleDialog.user.name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Marque o desmarque los roles de acceso para esta cuenta.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleDialog(null)}
                  aria-label="Cerrar diálogo"
                  className="rounded p-gutter-xs hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  ✕
                </button>
              </header>
              <div className="p-gutter-lg">
                <div
                  role="group"
                  aria-labelledby="manage-roles-list-title"
                  className="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container p-gutter-md"
                >
                  <h3
                    id="manage-roles-list-title"
                    className="font-label text-label-lg font-semibold"
                  >
                    Roles disponibles
                  </h3>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    {ALL_ROLES.map((roleName) => (
                      <label
                        key={roleName}
                        className="inline-flex cursor-pointer items-center gap-gutter-sm font-body text-body-md"
                      >
                        <input
                          type="checkbox"
                          name="manage-roles"
                          value={roleName}
                          defaultChecked={roleDialog.roles.includes(roleName)}
                        />
                        {roleName}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <footer className="flex items-center justify-end gap-gutter-sm border-t border-light-outline-variant bg-light-surface-container px-gutter-lg py-gutter-md">
                <button
                  type="button"
                  onClick={() => setRoleDialog(null)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-secondary disabled:opacity-70"
                >
                  Guardar cambios
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}

      {reactivateDialog ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-primary/50 p-gutter-md">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reactivate-user-title"
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-md border border-light-outline-variant bg-light-surface-container-low p-0 text-light-on-surface shadow-xl"
          >
            <form onSubmit={onReactivate} className="flex flex-col">
              <header className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant px-gutter-lg py-gutter-md">
                <div>
                  <h2
                    id="reactivate-user-title"
                    className="font-headline text-headline-md font-semibold"
                  >
                    Reactivar usuario — {reactivateDialog.user.name}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Revise los roles, registre el motivo y confirme la reactivación.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReactivateDialog(null)}
                  aria-label="Cerrar diálogo"
                  className="rounded p-gutter-xs hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  ✕
                </button>
              </header>
              <div className="flex flex-col gap-gutter-md p-gutter-lg">
                <div
                  role="group"
                  aria-labelledby="reactivate-roles-title"
                  className="flex flex-col gap-gutter-sm rounded border border-light-outline-variant bg-light-surface-container p-gutter-md"
                >
                  <h3
                    id="reactivate-roles-title"
                    className="font-label text-label-lg font-semibold"
                  >
                    Roles actuales
                  </h3>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    {ALL_ROLES.map((roleName) => (
                      <label
                        key={roleName}
                        className="inline-flex cursor-pointer items-center gap-gutter-sm font-body text-body-md"
                      >
                        <input
                          type="checkbox"
                          name="reactivate-roles"
                          value={roleName}
                          defaultChecked={reactivateDialog.user.roles.includes(roleName)}
                        />
                        {roleName}
                      </label>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg font-semibold">
                    Motivo de reactivación
                  </span>
                  <textarea
                    name="reason"
                    required
                    minLength={5}
                    maxLength={500}
                    rows={3}
                    className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-body text-body-md"
                  />
                </label>

                <label className="inline-flex cursor-pointer items-center gap-gutter-sm font-body text-body-md">
                  <input
                    type="checkbox"
                    checked={reactivationSecurity}
                    onChange={(event) => setReactivationSecurity(event.target.checked)}
                  />
                  La desactivación fue por seguridad
                </label>

                <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg font-semibold">
                      Contraseña temporal
                    </span>
                    <input
                      name="temporaryPassword"
                      type="password"
                      minLength={12}
                      required={reactivationSecurity}
                      autoComplete="new-password"
                      className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-lg font-semibold">
                      Confirmar contraseña temporal
                    </span>
                    <input
                      name="temporaryPasswordConfirm"
                      type="password"
                      minLength={12}
                      required={reactivationSecurity}
                      autoComplete="new-password"
                      className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm"
                    />
                  </label>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Si asigna una contraseña temporal, el usuario deberá cambiarla al entrar.
                </p>
              </div>
              <footer className="flex items-center justify-end gap-gutter-sm border-t border-light-outline-variant bg-light-surface-container px-gutter-lg py-gutter-md">
                <button
                  type="button"
                  onClick={() => setReactivateDialog(null)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-secondary disabled:opacity-70"
                >
                  Reactivar usuario
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}

      {pending ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-light-primary/50 p-gutter-md">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-action-title"
            aria-describedby="confirm-action-message"
            className="w-full max-w-md rounded-md border border-light-outline bg-light-surface-container-low p-0 text-light-on-surface shadow-xl"
          >
            <header className="border-b border-light-outline-variant px-gutter-lg py-gutter-md">
              <h2
                id="confirm-action-title"
                className="font-headline text-headline-md font-semibold"
              >
                {pending.type === "deactivate"
                  ? "Confirmar desactivación"
                  : pending.type === "no-roles"
                    ? "Confirmar cuenta sin roles"
                    : "Confirmar retiro de rol Admin"}
              </h2>
            </header>
            <div className="p-gutter-lg">
              <p
                id="confirm-action-message"
                className="font-body text-body-md text-light-on-surface-variant"
              >
                {pending.type === "deactivate"
                  ? `¿Está seguro de que desea desactivar la cuenta de ${pending.user.name}?`
                  : pending.type === "no-roles"
                    ? `¿Está seguro de que desea dejar la cuenta de ${pending.user.name} sin roles? Al entrar verá que no tiene permisos asignados.`
                    : `¿Está seguro de que desea quitar el rol Admin a ${pending.user.name}? Recuerde que no se puede quitar el rol Admin al último administrador.`}
              </p>
            </div>
            <footer className="flex items-center justify-end gap-gutter-sm border-t border-light-outline-variant bg-light-surface-container px-gutter-lg py-gutter-md">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm font-label text-label-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onConfirmPending}
                disabled={busy}
                className="rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-secondary disabled:opacity-70"
              >
                Confirmar
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}
