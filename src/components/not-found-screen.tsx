import Link from "next/link";

export function NotFoundScreen() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-16">
      <p className="text-muted text-xs tracking-[0.16em] uppercase">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        No encontramos esta página
      </h1>
      <p className="text-muted mt-3 max-w-2xl text-sm">
        Puede que la oferta haya cambiado de enlace o que el restaurante ya no
        esté en el directorio. Las ofertas vigentes se revisan todos los días.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
        <Link
          className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
          href="/"
        >
          Ofertas de hoy
        </Link>
        <Link
          className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
          href="/restaurantes"
        >
          Restaurantes
        </Link>
      </div>
    </main>
  );
}
