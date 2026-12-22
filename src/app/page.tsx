import Link from "next/link";
import { hasPermission, requireSession } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await requireSession();
  const canManageUsers = hasPermission(session.roles, "MANAGE_USERS");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-gutter-md py-gutter-lg sm:px-gutter-lg sm:py-gutter-xl">
      <section className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg sm:p-gutter-xl">
        <p className="text-sm font-medium uppercase tracking-wide text-light-on-surface-variant">
          Inicio
        </p>
        <h2 className="font-headline text-headline-lg font-semibold text-light-on-surface">
          Sistema de consulta documental
        </h2>
        <p className="max-w-2xl font-body text-body-md text-light-on-surface-variant">
          Sesión iniciada como {session.name} ({session.email}). Roles asignados:{" "}
          {session.roles.length > 0 ? session.roles.join(", ") : "Sin roles asignados"}.
        </p>
        {session.roles.length === 0 ? (
          <p
            role="alert"
            className="max-w-2xl rounded-md border border-light-secondary bg-light-secondary-container px-gutter-md py-gutter-sm font-body text-body-md font-semibold text-light-on-secondary-container"
          >
            Tu cuenta no tiene permisos asignados. Contacta al administrador.
          </p>
        ) : null}
        <p className="max-w-2xl font-body text-body-md text-light-on-surface-variant">
          Este sistema permite registrar e indexar la ubicación de documentos institucionales para
          facilitar su consulta. No reemplaza al archivo físico ni al repositorio institucional de
          archivos digitales.
        </p>
        {canManageUsers ? (
          <Link
            href="/admin/users"
            className="self-start rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            Administración de usuarios
          </Link>
        ) : null}
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface">
          Las funciones de búsqueda y registro estarán disponibles en fases posteriores.
        </div>
      </section>
    </main>
  );
}
