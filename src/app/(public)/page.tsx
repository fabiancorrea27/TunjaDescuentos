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

  const summary = `${offers.length} ${
    offers.length === 1 ? "oferta vigente" : "ofertas vigentes"
  } ${filtered ? "con estos filtros" : "hoy en Tunja"}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-sm first-letter:uppercase">{formatLongDate(today)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Ofertas Tunja
        </h1>
        {offers.length > 0 ? (
          <p className="text-muted mt-2 text-sm">{summary}</p>
        ) : null}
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

      <div className="grid gap-8 lg:mt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="lg:sticky lg:top-6">
          <FilterBar basePath="/" filters={filters} options={options} />
        </div>

        <section
          aria-label="Ofertas vigentes"
          className="border-line mt-8 grid gap-x-12 gap-y-0 border-t lg:mt-0 lg:grid-cols-2 lg:[background-image:linear-gradient(to_bottom,transparent_0,var(--color-line)_18%,var(--color-line)_82%,transparent_100%)] lg:[background-position:50%_0] lg:[background-repeat:no-repeat] lg:[background-size:1px_100%]"
        >
          {offers.length === 0 ? (
            filtered ? (
              <p className="text-muted text-sm sm:col-span-full">
                No hay ofertas vigentes con estos filtros.{" "}
                <Link
                  className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                  href="/"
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
            offers.map((offer) => <OfferCard key={offer.id} offer={offer} />)
          )}
        </section>
      </div>
    </main>
  );
}
