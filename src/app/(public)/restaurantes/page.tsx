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
  title: "Restaurantes",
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

  const summary =
    restaurants.length === 0
      ? filtered
        ? "Ningún restaurante coincide con los filtros"
        : "Todavía no hay restaurantes cargados"
      : `${restaurants.length} ${
          restaurants.length === 1 ? "restaurante" : "restaurantes"
        } en Tunja`;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-sm capitalize">{formatLongDate(today)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Restaurantes
        </h1>
        <p className="text-muted mt-2 text-sm">{summary}</p>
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

      <FilterBar
        basePath="/restaurantes"
        filters={filters}
        options={options}
      />

      <section
        aria-label="Restaurantes"
        className="mt-6 flex flex-col gap-4"
      >
        {restaurants.length === 0 ? (
          <p className="text-muted text-sm">
            No hay restaurantes con estos filtros.{" "}
            <Link
              className="text-ink underline underline-offset-4"
              href="/restaurantes"
            >
              Ver todos
            </Link>
          </p>
        ) : (
          restaurants.map((restaurant) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} />
          ))
        )}
      </section>
    </main>
  );
}
