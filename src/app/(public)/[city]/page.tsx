import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { OfferCard } from "@/components/offer-card";
import { Pagination } from "@/components/pagination";
import { formatLongDate } from "@/lib/dates";
import { requireCity } from "@/lib/locations/city";
import { getFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { parseOfferFilters } from "@/lib/offers/validation";
import {
  OFFERS_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";
import { cityDescription, cityPath, siteName } from "@/lib/site";

export const instant = false;

type CityPageProps = {
  params: Promise<{ city: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  await connection();
  const { city: slug } = await params;
  const city = await requireCity(slug);
  const title = `Ofertas de restaurantes en ${city.name} hoy`;
  const description = cityDescription(city);
  const path = cityPath(city.id);

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName,
      url: path,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CityHomePage({
  params,
  searchParams,
}: CityPageProps) {
  await connection();

  const { city: slug } = await params;
  const city = await requireCity(slug);
  const query = await searchParams;
  const today = new Date();
  const basePath = cityPath(city.id);

  const allOffers = await readOrUnavailable(() =>
    offerReader.getActiveOffers(city.id, today),
  );
  if (allOffers === null) {
    return <ErrorScreen />;
  }

  const options = getFilterOptions(allOffers);
  const filters = parseOfferFilters(query, options);
  const offers = await readOrUnavailable(() =>
    offerReader.getActiveOffers(city.id, today, filters),
  );
  if (offers === null) {
    return <ErrorScreen />;
  }

  const offersPage = paginate(
    offers,
    parsePage(query.pagina),
    OFFERS_PER_PAGE,
  );
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const summary = `${offers.length} ${
    offers.length === 1 ? "oferta vigente" : "ofertas vigentes"
  }${filtered ? " con estos filtros" : ""}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pt-6 pb-12 sm:py-12">
      <header className="border-line border-b pb-4 sm:pb-6">
        <h1
          className="scroll-mt-4 text-2xl font-semibold tracking-tight sm:text-3xl"
          id="ofertas-vigentes"
        >
          Ofertas de restaurantes en {city.name}
        </h1>
        <p className="text-muted mt-2 text-sm first-letter:uppercase">
          {formatLongDate(today)}
          {offers.length > 0 ? ` · ${summary}` : null}
        </p>
      </header>

      {offersPage.items.length > 0 ? (
        <JsonLd
          data={buildItemListJsonLd(
            offersPage.items.map((offer) => ({
              name: offer.title,
              path: cityPath(city.id, `/oferta/${offer.id}`),
            })),
          )}
        />
      ) : null}

      <div className="grid gap-5 lg:mt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-6">
          <FilterBar basePath={basePath} filters={filters} options={options} />
        </div>

        <div>
          <section
            aria-label="Ofertas vigentes"
            className="border-line column-rule grid gap-x-12 gap-y-0 lg:mt-0 lg:border-t lg:grid-cols-2"
          >
            {offers.length === 0 ? (
              filtered ? (
                <p className="text-muted text-sm sm:col-span-full">
                  No hay ofertas vigentes con estos filtros.{" "}
                  <Link
                    className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                    href={basePath}
                  >
                    Ver todas las ofertas
                  </Link>
                </p>
              ) : (
                <p className="text-muted text-sm sm:col-span-full">
                  Vuelve mañana: las cuentas de Instagram se revisan todos los
                  días.
                </p>
              )
            ) : (
              offersPage.items.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))
            )}
          </section>
          <Pagination
            buildHref={(page) =>
              pageHref(
                basePath,
                { categoria: filters.category, zona: filters.zone },
                "pagina",
                page,
              )
            }
            label="Paginación de ofertas vigentes"
            page={offersPage.page}
            scrollTargetId="ofertas-vigentes"
            totalPages={offersPage.totalPages}
          />
        </div>
      </div>
    </main>
  );
}
