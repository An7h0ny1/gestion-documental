import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Consulta documental",
  description: "Sistema de búsqueda, indexación y consulta documental institucional.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">
        <div className="flex min-h-screen flex-col">
          <header className="border-b border-stone-200 bg-white">
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">
                  Sistema institucional
                </p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-stone-900 sm:text-2xl">
                  Consulta documental
                </h1>
              </div>
              <p className="hidden text-sm text-stone-500 sm:block">
                Búsqueda e indexación documental
              </p>
            </div>
            <nav
              aria-label="Navegación principal"
              className="border-t border-stone-100 bg-stone-50"
            >
              <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-2 sm:px-6">
                <span className="text-sm text-stone-500">Navegación disponible próximamente.</span>
              </div>
            </nav>
          </header>

          <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6">
            {children}
          </main>

          <footer className="border-t border-stone-200 bg-white">
            <div className="mx-auto w-full max-w-6xl px-4 py-4 text-sm text-stone-500 sm:px-6">
              Consulta documental · Uso institucional
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
