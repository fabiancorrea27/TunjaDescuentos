import type { Metadata } from "next";

import { CreateRestaurantForm } from "@/app/admin/(panel)/restaurantes/create-restaurant-form";
import { readOrUnavailable } from "@/lib/offers/read";
import { getCatalogRestaurants } from "@/lib/restaurants/repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Restaurantes",
  robots: { index: false, follow: false },
};

export default async function RestaurantsPage() {
  const restaurants = await readOrUnavailable(getCatalogRestaurants);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Restaurantes</h1>
      <p className="text-muted mt-2 text-sm">
        Las ofertas del scraper entran solo si su cuenta está aquí. Si la entrega
        reporta una cuenta desconocida, créala con ese mismo nombre y vuelve a
        entregar el archivo: no hace falta capturar de nuevo.
      </p>

      <CreateRestaurantForm />

      {restaurants === null ? (
        <p className="text-muted mt-10 text-sm" role="alert">
          No se pudo leer el directorio ahora mismo. Inténtalo de nuevo.
        </p>
      ) : (
        <section className="border-line mt-12 border-t pt-6">
          <h2 className="text-lg font-semibold tracking-tight">
            En el directorio
          </h2>
          <p className="text-muted mt-2 text-sm">
            {restaurants.length === 0
              ? "Todavía no hay restaurantes."
              : `${restaurants.length} ${
                  restaurants.length === 1 ? "restaurante" : "restaurantes"
                }. Sin cuenta de Instagram, el scraper no puede asignarle ofertas.`}
          </p>

          {restaurants.length > 0 ? (
            <ul className="mt-6 grid gap-0">
              {restaurants.map((restaurant) => (
                <li
                  className="border-line flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b py-3 first:border-t"
                  key={restaurant.id}
                >
                  <div className="min-w-0">
                    <p className="font-medium">{restaurant.name}</p>
                    <p className="text-muted text-xs">
                      {restaurant.category}
                      {restaurant.zone === null ? "" : ` · ${restaurant.zone}`}
                      {" · "}
                      {restaurant.account === null
                        ? "sin cuenta"
                        : `@${restaurant.account}`}
                    </p>
                  </div>
                  <p className="text-muted shrink-0 text-xs">
                    {restaurant.activeOffers}{" "}
                    {restaurant.activeOffers === 1 ? "oferta" : "ofertas"}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      )}
    </main>
  );
}
