import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { RestaurantCard } from "@/components/restaurant-card";
import { formatLongDate } from "@/lib/dates";
import { getRestaurantFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { parseOfferFilters } from "@/lib/offers/validation";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

export const metadata: Metadata = {
  title: "Restaurantes en Tunja",
  description:
    "Directorio de restaurantes de Tunja con ofertas vigentes, por categoría y zona.",
  alternates: { canonical: "/restaurantes" },
};

export default async function RestaurantsPage({
  searchParams,
}: PageProps<"/restaurantes">) {
  await connection();

  const params = await searchParams;
  const today = new Date();
  const allRestaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(today),
  );
  if (allRestaurants === null) {
    return <ErrorScreen />;
  }

  const options = getRestaurantFilterOptions(allRestaurants);
  const filters = parseOfferFilters(params, options);
  const restaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(today, filters),
  );
  if (restaurants === null) {
    return <ErrorScreen />;
  }
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const summary = `${restaurants.length} ${
    restaurants.length === 1 ? "restaurante" : "restaurantes"
  } en Tunja`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pt-6 pb-12 sm:py-12">
      <header className="border-line border-b pb-4 sm:pb-6">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Restaurantes en Tunja
            </h1>
            <p className="text-muted mt-2 text-sm first-letter:uppercase">
              {formatLongDate(today)}
              {restaurants.length > 0 ? ` · ${summary}` : null}
            </p>
          </div>
          <Link
            className="text-ink border-line hover:border-muted inline-flex min-h-11 items-center rounded-lg border px-3.5 text-sm"
            href="/agregar-restaurante"
          >
            Agrega tu restaurante
          </Link>
        </div>
      </header>

      {restaurants.length > 0 ? (
        <JsonLd
          data={buildItemListJsonLd(
            restaurants.map((restaurant) => ({
              name: restaurant.name,
              path: `/restaurantes/${restaurant.id}`,
            })),
          )}
        />
      ) : null}

      <div className="grid gap-5 lg:mt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-6">
          <FilterBar
            basePath="/restaurantes"
            filters={filters}
            options={options}
          />
        </div>

        <section
          aria-label="Restaurantes"
          className="mt-8 grid gap-4 sm:grid-cols-2 lg:mt-0 xl:grid-cols-3"
        >
          {restaurants.length === 0 ? (
            <p className="text-muted text-sm sm:col-span-full">
              {filtered
                ? "No hay restaurantes con estos filtros."
                : "Todavía no hay restaurantes cargados."}{" "}
              {filtered ? (
                <Link
                  className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                  href="/restaurantes"
                >
                  Ver todos
                </Link>
              ) : null}
            </p>
          ) : (
            restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))
          )}
        </section>
      </div>
    </main>
  );
}
