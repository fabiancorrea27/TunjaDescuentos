"use client";

import Link from "next/link";

export function ErrorScreen({ retry }: { retry?: () => void }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <p className="text-danger text-xs tracking-[0.16em] uppercase">Algo falló</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        No pudimos cargar esta página
      </h1>
      <p className="text-muted mt-3 text-sm">
        Es un problema nuestro, no tuyo. Puedes reintentar o volver a las
        ofertas de hoy.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
        {retry === undefined ? null : (
          <button
            className="border-muted bg-surface inline-flex min-h-11 items-center rounded-lg border px-4 font-medium"
            onClick={() => retry()}
            type="button"
          >
            Reintentar
          </button>
        )}
        <Link
          className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
          href="/"
        >
          Ofertas de hoy
        </Link>
      </div>
    </main>
  );
}
