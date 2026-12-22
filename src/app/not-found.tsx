import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl rounded-lg border border-stone-200 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-stone-500">Error 404</p>
      <h2 className="mt-2 text-2xl font-semibold text-stone-900">Página no encontrada</h2>
      <p className="mt-4 text-base leading-7 text-stone-700">
        La página que busca no existe o fue movida. Verifique la dirección o vuelva al inicio.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
      >
        Volver al inicio
      </Link>
    </section>
  );
}
