import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { hasPermission } from "@/modules/auth/permissions";
import { getSessionContext } from "@/modules/auth/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Consulta Documental Universitaria",
  description: "Sistema interno de consulta documental universitaria.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSessionContext();
  const canManageUsers = session ? hasPermission(session.roles, "MANAGE_USERS") : false;

  return (
    <html lang="es">
      <body className="bg-light-surface text-light-on-surface font-body antialiased">
        <div className="min-h-screen flex flex-col">
          <header className="bg-light-surface-container-low border-b border-light-outline-variant">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-gutter-md px-gutter-md py-gutter-md sm:px-gutter-lg">
              <Link
                href="/"
                className="flex items-center gap-gutter-sm rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <svg
                  className="h-6 w-6 text-light-on-surface"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M3 10h18M5 10v9M9 10v9M15 10v9M19 10v9M2 19h20M12 3l9 4H3l9-4Z" />
                </svg>
                <span className="font-headline text-title-md font-semibold">
                  Consulta Documental Universitaria
                </span>
              </Link>

              <nav
                aria-label="Navegación principal"
                className="flex flex-wrap items-center gap-gutter-sm"
              >
                {session ? (
                  <>
                    <Link
                      href="/"
                      className="rounded border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                    >
                      Inicio
                    </Link>
                    {canManageUsers ? (
                      <Link
                        href="/admin/users"
                        className="rounded border border-light-outline-variant px-gutter-md py-gutter-xs font-label text-label-lg text-light-on-surface transition-colors hover:bg-light-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                      >
                        Administración de usuarios
                      </Link>
                    ) : null}
                    <SignOutButton />
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="rounded bg-light-primary px-gutter-md py-gutter-xs font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  >
                    Inicio de sesión
                  </Link>
                )}
              </nav>
            </div>
          </header>

          <main className="flex-1">{children}</main>

          <footer className="border-t border-light-outline-variant bg-light-surface-container-low">
            <div className="mx-auto w-full max-w-6xl px-gutter-md py-gutter-md sm:px-gutter-lg">
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Sistema interno de consulta documental universitaria · La autorización y las reglas
                de rol se validan en el servidor.
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
