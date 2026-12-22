export default function Home() {
  return (
    <section className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium uppercase tracking-wide text-stone-500">Inicio</p>
      <h2 className="mt-2 text-2xl font-semibold text-stone-900">
        Sistema de consulta documental
      </h2>
      <p className="mt-4 max-w-2xl text-base leading-7 text-stone-700">
        Este sistema permite registrar e indexar la ubicación de documentos institucionales para
        facilitar su consulta. No reemplaza al archivo físico ni al repositorio institucional de
        archivos digitales.
      </p>
      <div className="mt-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Las funciones de búsqueda y registro estarán disponibles en fases posteriores.
      </div>
    </section>
  );
}
