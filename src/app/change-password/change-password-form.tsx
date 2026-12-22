"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function ChangePasswordForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);

    try {
      const response = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: form.get("password"),
          passwordConfirm: form.get("passwordConfirm"),
        }),
      });
      if (response.ok) {
        router.push("/");
        router.refresh();
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(body?.error ?? "No se pudo cambiar la contraseña.");
    } catch {
      setError("No se pudo cambiar la contraseña.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
      {error ? (
        <div
          role="alert"
          className="rounded border border-light-secondary bg-light-secondary-container px-gutter-md py-gutter-sm font-body text-body-sm font-semibold text-light-on-secondary-container"
        >
          {error}
        </div>
      ) : null}
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-lg font-semibold">Nueva contraseña</span>
        <input
          name="password"
          type="password"
          required
          minLength={12}
          autoComplete="new-password"
          className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm"
        />
      </label>
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-lg font-semibold">Confirmar nueva contraseña</span>
        <input
          name="passwordConfirm"
          type="password"
          required
          minLength={12}
          autoComplete="new-password"
          className="rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-sm"
        />
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="rounded border border-light-primary bg-light-primary px-gutter-md py-gutter-sm font-label text-label-lg text-light-on-primary hover:bg-light-secondary disabled:opacity-70"
      >
        {submitting ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
