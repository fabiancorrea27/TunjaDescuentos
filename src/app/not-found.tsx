import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Página no encontrada",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <p className="text-muted text-xs tracking-[0.16em] uppercase">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        No encontramos esta página
      </h1>
      <p className="text-muted mt-3 text-sm">
        Puede que la oferta haya cambiado de enlace o que el restaurante ya no
        esté en el directorio. Las ofertas vigentes se revisan todos los días.
      </p>
      <div className="mt-6 flex flex-wrap gap-5 text-sm">
        <Link className="text-ink underline underline-offset-4" href="/">
          Ofertas de hoy
        </Link>
        <Link
          className="text-ink underline underline-offset-4"
          href="/restaurantes"
        >
          Restaurantes
        </Link>
      </div>
    </main>
  );
}
