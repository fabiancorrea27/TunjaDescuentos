import Link from "next/link";
import type { ReactNode } from "react";

import { JsonLd } from "@/components/json-ld";
import { LinkPending } from "@/components/link-pending";
import { NavLinks } from "@/components/nav-links";
import type { CityRef } from "@/lib/locations/catalog";
import { cityPath, siteName } from "@/lib/site";
import { buildWebSiteJsonLd } from "@/lib/seo/structured-data";

export function PublicShell({
  city,
  cities,
  children,
}: {
  city: CityRef | null;
  cities: CityRef[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        className="sr-only focus:not-sr-only focus:bg-canvas focus:text-ink focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:shadow-lg"
        href="#contenido"
      >
        Saltar al contenido
      </a>

      <header className="border-line border-b">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-0 px-5 py-1">
          <Link
            className="text-muted inline-flex min-h-11 shrink-0 items-center text-xs font-semibold tracking-[0.16em] uppercase"
            href="/"
          >
            {siteName}
          </Link>
          {city === null ? null : (
            <>
              {cities.length > 1 ? (
                <details className="relative shrink-0">
                  <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-xs [&::-webkit-details-marker]:hidden">
                    {city.name}
                    <span aria-hidden="true">▾</span>
                  </summary>
                  <nav
                    aria-label="Cambiar de ciudad"
                    className="border-line bg-canvas absolute left-0 z-50 mt-0 flex min-w-40 flex-col rounded-lg border p-2 text-sm shadow-lg"
                  >
                    {cities.map((item) => (
                      <Link
                        aria-current={item.id === city.id ? "page" : undefined}
                        className={
                          item.id === city.id
                            ? "text-ink inline-flex min-h-10 items-center rounded px-2 font-medium underline underline-offset-4"
                            : "text-muted hover:text-ink inline-flex min-h-10 items-center rounded px-2 underline underline-offset-4"
                        }
                        href={`/${item.id}`}
                        key={item.id}
                      >
                        {item.name}
                        <LinkPending label={`Cargando ofertas de ${item.name}`} />
                      </Link>
                    ))}
                  </nav>
                </details>
              ) : null}
              <Link
                className="text-muted hover:text-ink active:text-ink inline-flex min-h-11 items-center whitespace-nowrap text-xs md:hidden"
                href={cityPath(city.id, "/enviar")}
              >
                Envía tu oferta
              </Link>
              <NavLinks cityId={city.id} />
            </>
          )}
        </div>
      </header>

      <div className="flex-1" id="contenido" tabIndex={-1}>
        {children}
      </div>

      {city === null ? <JsonLd data={buildWebSiteJsonLd()} /> : null}

      <footer className="border-line border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-5 py-6 text-sm text-muted">
          <p>
            Ofertas tomadas de publicaciones públicas en Instagram de restaurantes
            de Colombia. Confirma la vigencia en el local antes de ir.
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
