import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { OfferCard } from "@/components/offer-card";
import { formatLongDate } from "@/lib/dates";
import { getFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { parseOfferFilters } from "@/lib/offers/validation";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home({ searchParams }: PageProps<"/">) {
  await connection();

  const params = await searchParams;
  const today = new Date();
  const allOffers = await readOrUnavailable(() =>
    offerReader.getActiveOffers(today),
  );
  if (allOffers === null) {
    return <ErrorScreen />;
  }

  const options = getFilterOptions(allOffers);
  const filters = parseOfferFilters(params, options);
  const offers = await readOrUnavailable(() =>
    offerReader.getActiveOffers(today, filters),
  );
  if (offers === null) {
    return <ErrorScreen />;
  }
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const summary =
    offers.length === 0
      ? filtered
        ? "Ninguna oferta coincide con los filtros"
        : "Hoy no hay ofertas vigentes en Tunja"
      : `${offers.length} ${
          offers.length === 1 ? "oferta vigente" : "ofertas vigentes"
        } ${filtered ? "con estos filtros" : "hoy en Tunja"}`;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-sm capitalize">{formatLongDate(today)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Ofertas Tunja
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

      <FilterBar basePath="/" filters={filters} options={options} />

      <section
        aria-label="Ofertas vigentes"
        className="mt-6 flex flex-col gap-4"
      >
        {offers.length === 0 ? (
          filtered ? (
            <p className="text-muted text-sm">
              No hay ofertas vigentes con estos filtros.{" "}
              <Link className="text-ink underline underline-offset-4" href="/">
                Ver todas las ofertas
              </Link>
            </p>
          ) : (
            <p className="text-muted text-sm">
              Vuelve mañana: las cuentas de Instagram se revisan todos los días.
            </p>
          )
        ) : (
          offers.map((offer) => <OfferCard key={offer.id} offer={offer} />)
        )}
      </section>
    </main>
  );
}
