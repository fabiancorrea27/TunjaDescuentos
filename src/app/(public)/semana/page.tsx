import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { OfferCard } from "@/components/offer-card";
import { formatLongDate, formatLongDay } from "@/lib/dates";
import { getFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { parseOfferFilters } from "@/lib/offers/validation";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

export const metadata: Metadata = {
  title: "Próximos siete días",
  description:
    "Ofertas de restaurantes de Tunja que empiezan en los próximos siete días.",
  alternates: { canonical: "/semana" },
};

export default async function WeekPage({
  searchParams,
}: PageProps<"/semana">) {
  await connection();

  const params = await searchParams;
  const today = new Date();
  const upcoming = await readOrUnavailable(() =>
    offerReader.getUpcomingOffers(today),
  );
  if (upcoming === null) {
    return <ErrorScreen />;
  }

  const options = getFilterOptions(upcoming);
  const filters = parseOfferFilters(params, options);
  const offers = await readOrUnavailable(() =>
    offerReader.getUpcomingOffers(today, filters),
  );
  if (offers === null) {
    return <ErrorScreen />;
  }
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const days = new Map<string, OfferWithRestaurant[]>();
  for (const offer of offers) {
    const group = days.get(offer.validFrom);
    if (group === undefined) {
      days.set(offer.validFrom, [offer]);
    } else {
      group.push(offer);
    }
  }

  const summary =
    offers.length === 0
      ? filtered
        ? "Ninguna oferta coincide con los filtros"
        : "Sin ofertas anunciadas para los próximos siete días"
      : `${offers.length} ${
          offers.length === 1 ? "oferta empieza" : "ofertas empiezan"
        } en los próximos siete días`;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-sm capitalize">{formatLongDate(today)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Próximos siete días
        </h1>
        <p className="text-muted mt-2 text-sm">{summary}</p>
      </header>

      {offers.length > 0 ? (
        <JsonLd
          data={buildItemListJsonLd(
            offers.map((offer) => ({
              name: offer.title,
              path: `/oferta/${offer.id}`,
            })),
          )}
        />
      ) : null}

      <FilterBar basePath="/semana" filters={filters} options={options} />

      <div className="mt-8 flex flex-col gap-8">
        {offers.length === 0 ? (
          filtered ? (
            <p className="text-muted text-sm">
              No hay ofertas con estos filtros.{" "}
              <Link
                className="text-ink underline underline-offset-4"
                href="/semana"
              >
                Ver todas
              </Link>
            </p>
          ) : (
            <p className="text-muted text-sm">
              No hay ofertas anunciadas para los próximos siete días. Las
              vigentes de hoy están en{" "}
              <Link
                className="text-ink underline underline-offset-4"
                href="/"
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
              <h2 className="text-muted text-sm capitalize">
                {formatLongDay(day)}
              </h2>
              {group.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </section>
          ))
        )}
      </div>
    </main>
  );
}
