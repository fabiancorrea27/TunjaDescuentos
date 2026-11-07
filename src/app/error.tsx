"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-16">
      <p className="text-muted text-xs tracking-[0.16em] uppercase">Algo falló</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        No pudimos cargar esta página
      </h1>
      <p className="text-muted mt-3 text-sm">
        Es un problema nuestro, no tuyo. Puedes reintentar o volver a las
        ofertas de hoy.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
        <button
          className="border-line rounded-lg border bg-white px-4 py-2 font-medium"
          onClick={() => reset()}
          type="button"
        >
          Reintentar
        </button>
        <Link className="text-ink underline underline-offset-4" href="/">
          Ofertas de hoy
        </Link>
      </div>
    </main>
  );
}
