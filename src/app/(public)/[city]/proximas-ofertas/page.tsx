import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { OfferCard } from "@/components/offer-card";
import { Pagination } from "@/components/pagination";
import { formatLongDate, formatLongDay } from "@/lib/dates";
import { requireCity } from "@/lib/locations/city";
import { getFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { parseOfferFilters } from "@/lib/offers/validation";
import {
  OFFERS_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";
import { cityPath } from "@/lib/site";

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
  const path = cityPath(city.id, "/proximas-ofertas");

  return {
    title: `Próximas ofertas en ${city.name}`,
    description: `Ofertas de restaurantes de ${city.name} que empiezan en los próximos siete días.`,
    alternates: { canonical: path },
  };
}

export default async function UpcomingOffersPage({
  params,
  searchParams,
}: CityPageProps) {
  await connection();

  const { city: slug } = await params;
  const city = await requireCity(slug);
  const query = await searchParams;
  const today = new Date();
  const basePath = cityPath(city.id, "/proximas-ofertas");

  const upcoming = await readOrUnavailable(() =>
    offerReader.getUpcomingOffers(city.id, today),
  );
  if (upcoming === null) {
    return <ErrorScreen />;
  }

  const options = getFilterOptions(upcoming);
  const filters = parseOfferFilters(query, options);
  const offers = await readOrUnavailable(() =>
    offerReader.getUpcomingOffers(city.id, today, filters),
  );
  if (offers === null) {
    return <ErrorScreen />;
  }

  const offersPage = paginate(offers, parsePage(query.pagina), OFFERS_PER_PAGE);
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const days = new Map<string, OfferWithRestaurant[]>();
  for (const offer of offersPage.items) {
    const group = days.get(offer.validFrom);
    if (group === undefined) {
      days.set(offer.validFrom, [offer]);
    } else {
      group.push(offer);
    }
  }

  const summary = `${offers.length} ${
    offers.length === 1 ? "oferta empieza" : "ofertas empiezan"
  } en los próximos siete días`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pt-6 pb-12 sm:py-12">
      <header className="border-line border-b pb-4 sm:pb-6">
        <h1
          className="scroll-mt-4 text-2xl font-semibold tracking-tight sm:text-3xl"
          id="proximas-ofertas"
        >
          Próximas ofertas en {city.name}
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

        <div className="mt-8 flex flex-col gap-10 lg:mt-0">
          {offers.length === 0 ? (
            filtered ? (
              <p className="text-muted text-sm">
                No hay ofertas con estos filtros.{" "}
                <Link
                  className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                  href={basePath}
                >
                  Ver todas
                </Link>
              </p>
            ) : (
              <p className="text-muted text-sm">
                No hay ofertas anunciadas para los próximos siete días. Las
                vigentes de hoy están en{" "}
                <Link
                  className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                  href={cityPath(city.id)}
                >
                  la portada
                </Link>
                .
              </p>
            )
          ) : (
            [...days.entries()].map(([day, group]) => (
              <section
                aria-label={`Ofertas que empiezan el ${formatLongDay(day)}`}
                className="flex flex-col gap-4"
                key={day}
              >
                <h2 className="text-muted text-sm first-letter:uppercase">
                  {formatLongDay(day)}
                </h2>
                <div className="border-line grid gap-x-12 gap-y-0 border-t sm:grid-cols-2">
                  {group.map((offer) => (
                    <OfferCard key={offer.id} level={3} offer={offer} />
                  ))}
                </div>
              </section>
            ))
          )}
          <Pagination
            buildHref={(page) =>
              pageHref(
                basePath,
                { categoria: filters.category, zona: filters.zone },
                "pagina",
                page,
              )
            }
            label="Paginación de próximas ofertas"
            page={offersPage.page}
            scrollTargetId="proximas-ofertas"
            totalPages={offersPage.totalPages}
          />
        </div>
      </div>
    </main>
  );
}
