"use client";

import { useState, type FormEvent } from "react";

const GENERIC_ERROR = "Credenciales inválidas o cuenta inactiva.";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!event.currentTarget.checkValidity()) return;

    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });

      if (response.ok) {
        window.location.assign(
          response.headers.get("x-password-change-required") === "true"
            ? "/change-password"
            : nextPath,
        );
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="login-title"
      className="flex w-full max-w-md flex-col gap-gutter-lg rounded-md border border-light-outline-variant bg-light-surface-container-low p-gutter-lg sm:p-gutter-xl"
    >
      <div className="flex flex-col gap-gutter-xs">
        <h1
          id="login-title"
          className="font-headline text-headline-lg font-semibold text-light-on-surface"
        >
          Inicio de sesión
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Acceso restringido al personal autorizado. Las cuentas son creadas por un administrador.
        </p>
      </div>

      <div
        id="login-error-alert"
        role="alert"
        hidden={error === null}
        className="flex items-start gap-gutter-sm rounded border border-light-secondary bg-light-secondary-container px-gutter-md py-gutter-sm text-light-on-secondary-container"
      >
        <svg
          className="mt-0.5 h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v5M12 16.5h.01" />
        </svg>
        <span className="font-body text-body-sm font-semibold">{error ?? GENERIC_ERROR}</span>
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-gutter-md" noValidate>
        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="login-email"
            className="font-label text-label-lg font-semibold text-light-on-surface"
          >
            Correo electrónico
          </label>
          <div className="relative flex items-center">
            <svg
              className="pointer-events-none absolute left-3 h-5 w-5 text-light-on-surface-variant"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              inputMode="email"
              required
              placeholder="usuario@universidad.edu"
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-gutter-sm pl-10 pr-gutter-md font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <label
            htmlFor="login-password"
            className="font-label text-label-lg font-semibold text-light-on-surface"
          >
            Contraseña
          </label>
          <div className="relative flex items-center">
            <svg
              className="pointer-events-none absolute left-3 h-5 w-5 text-light-on-surface-variant"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="5" y="10" width="14" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              placeholder="Ingrese su contraseña"
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-low py-gutter-sm pl-10 pr-gutter-md font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-2 focus:ring-light-primary"
            />
          </div>
        </div>

        <div className="pt-gutter-xs">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg font-semibold text-light-on-primary transition-colors hover:bg-light-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 disabled:opacity-70"
          >
            {submitting ? "Verificando…" : "Iniciar sesión"}
          </button>
        </div>
      </form>
    </section>
  );
}
