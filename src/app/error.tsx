"use client";

import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // Se registra el error en consola del navegador para diagnóstico local.
    // No se muestran detalles técnicos al usuario.
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto max-w-xl rounded-lg border border-red-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-red-700">Error</p>
      <h2 className="mt-2 text-2xl font-semibold text-stone-900">Ocurrió un problema</h2>
      <p className="mt-4 text-base leading-7 text-stone-700">
        No fue posible mostrar esta página en este momento. Intente nuevamente.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 inline-flex rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        Intentar de nuevo
      </button>
    </section>
  );
}
