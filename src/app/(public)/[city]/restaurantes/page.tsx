import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { FilterBar } from "@/components/filter-bar";
import { JsonLd } from "@/components/json-ld";
import { RestaurantCard } from "@/components/restaurant-card";
import { formatLongDate } from "@/lib/dates";
import { requireCity } from "@/lib/locations/city";
import { getRestaurantFilterOptions } from "@/lib/offers/query";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { parseOfferFilters } from "@/lib/offers/validation";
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

  return {
    title: `Restaurantes en ${city.name}`,
    description: `Directorio de restaurantes de ${city.name} con ofertas vigentes, por categoría y zona.`,
    alternates: { canonical: cityPath(city.id, "/restaurantes") },
  };
}

export default async function RestaurantsPage({
  params,
  searchParams,
}: CityPageProps) {
  await connection();

  const { city: slug } = await params;
  const city = await requireCity(slug);
  const query = await searchParams;
  const today = new Date();
  const basePath = cityPath(city.id, "/restaurantes");

  const allRestaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(city.id, today),
  );
  if (allRestaurants === null) {
    return <ErrorScreen />;
  }

  const options = getRestaurantFilterOptions(allRestaurants);
  const filters = parseOfferFilters(query, options);
  const restaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(city.id, today, filters),
  );
  if (restaurants === null) {
    return <ErrorScreen />;
  }
  const filtered = filters.category !== undefined || filters.zone !== undefined;

  const summary = `${restaurants.length} ${
    restaurants.length === 1 ? "restaurante" : "restaurantes"
  } en ${city.name}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pt-6 pb-12 sm:py-12">
      <header className="border-line border-b pb-4 sm:pb-6">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Restaurantes en {city.name}
            </h1>
            <p className="text-muted mt-2 text-sm first-letter:uppercase">
              {formatLongDate(today)}
              {restaurants.length > 0 ? ` · ${summary}` : null}
            </p>
          </div>
          <Link
            className="text-ink border-line hover:border-muted inline-flex min-h-11 items-center rounded-lg border px-3.5 text-sm"
            href={cityPath(city.id, "/agregar-restaurante")}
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
              path: cityPath(city.id, `/restaurantes/${restaurant.id}`),
            })),
          )}
        />
      ) : null}

      <div className="grid gap-5 lg:mt-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="min-w-0 lg:sticky lg:top-6">
          <FilterBar basePath={basePath} filters={filters} options={options} />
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
                  href={basePath}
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
