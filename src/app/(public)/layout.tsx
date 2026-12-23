import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/json-ld";
import { NavLinks } from "@/components/nav-links";
import { buildWebSiteJsonLd } from "@/lib/seo/structured-data";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        className="sr-only focus:not-sr-only focus:bg-canvas focus:text-ink focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:shadow-lg"
        href="#contenido"
      >
        Saltar al contenido
      </a>

      <header className="border-line border-b">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2">
          <Link
            className="text-muted inline-flex min-h-11 shrink-0 items-center text-xs font-semibold tracking-[0.16em] uppercase"
            href="/"
          >
            Ofertas Tunja
          </Link>
          <Link
            className="text-muted hover:text-ink active:text-ink inline-flex min-h-11 items-center whitespace-nowrap text-xs md:hidden"
            href="/enviar"
          >
            Envía tu oferta
          </Link>
          <NavLinks />
        </div>
      </header>

      <div className="flex-1" id="contenido" tabIndex={-1}>
        {children}
      </div>

      <JsonLd data={buildWebSiteJsonLd()} />

      <footer className="border-line border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-5 py-6 text-sm text-muted">
          <p>
            Ofertas tomadas de publicaciones públicas de restaurantes de Tunja en
            Instagram. Confirma la vigencia en el local antes de ir.
          </p>
          <nav
            aria-label="Información legal"
            className="flex flex-wrap items-center gap-x-5"
          >
            <Link
              className="hover:text-ink inline-flex min-h-11 items-center underline underline-offset-4"
              href="/privacidad"
            >
              Privacidad
            </Link>
            <Link
              className="hover:text-ink inline-flex min-h-11 items-center underline underline-offset-4"
              href="/terminos"
            >
              Términos
            </Link>
            <a
              className="hover:text-ink inline-flex min-h-11 items-center underline underline-offset-4"
              href="https://github.com/fabiancorrea27"
              rel="me noopener noreferrer"
              target="_blank"
            >
              Fabian Correa en GitHub
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
