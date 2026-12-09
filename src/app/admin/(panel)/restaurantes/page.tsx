import type { Metadata } from "next";

import {
  archiveRestaurantAction,
  unarchiveRestaurantAction,
} from "@/app/admin/actions";
import { CreateRestaurantForm } from "@/app/admin/(panel)/restaurantes/create-restaurant-form";
import { EditRestaurantForm } from "@/app/admin/(panel)/restaurantes/edit-restaurant-form";
import { readOrUnavailable } from "@/lib/offers/read";
import { neighbourhoodLabel } from "@/lib/restaurants/options";
import { getCatalogRestaurants } from "@/lib/restaurants/repository";

export const instant = false;

// The panel reads the same label the public cards show: the neighbourhood, with
// the filter zone only standing in for rows saved before the list existed.
function spotOf(restaurant: {
  neighbourhood: string | null;
  zone: string | null;
}): string | null {
  return neighbourhoodLabel(restaurant.neighbourhood) ?? restaurant.zone;
}

export const metadata: Metadata = {
  title: "Restaurantes",
  robots: { index: false, follow: false },
};

export default async function RestaurantsPage() {
  const restaurants = await readOrUnavailable(getCatalogRestaurants);

  const live = restaurants?.filter((restaurant) => !restaurant.archived) ?? [];
  const archived = restaurants?.filter((restaurant) => restaurant.archived) ?? [];

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Restaurantes</h1>
      <p className="text-muted mt-2 max-w-[70ch] text-sm">
        Las ofertas del scraper entran solo si su cuenta está aquí. Si la entrega
        reporta una cuenta desconocida, créala con ese mismo nombre y vuelve a
        entregar el archivo: no hace falta capturar de nuevo.
      </p>

      {/* The page is wide for the card grid, but a form is read line by line: a
          full width input would stretch to 72rem. */}
      <div className="max-w-2xl">
        <CreateRestaurantForm />
      </div>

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
            {live.length === 0
              ? "Todavía no hay restaurantes."
              : `${live.length} ${
                  live.length === 1 ? "restaurante" : "restaurantes"
                }. Sin cuenta de Instagram, el scraper no puede asignarle ofertas.`}
          </p>

          {live.length > 0 ? (
            <ul className="mt-6 grid items-start gap-5 md:grid-cols-2">
              {live.map((restaurant) => (
                <li key={restaurant.id}>
                  <article className="border-line bg-surface flex flex-col rounded-lg border p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <div className="min-w-0">
                        <p className="font-medium">{restaurant.name}</p>
                        <p className="text-muted text-xs">
                          {restaurant.category}
                          {spotOf(restaurant) === null
                            ? ""
                            : ` · ${spotOf(restaurant)}`}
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
                    </div>

                    <details className="group border-line mt-4 border-t pt-3">
                      <summary className="text-ink hover:bg-canvas inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">Editar</span>
                        <span className="hidden group-open:inline">Cerrar</span>
                        <svg
                          aria-hidden="true"
                          className="transition-transform group-open:rotate-180"
                          fill="none"
                          height="16"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          width="16"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </summary>

                      <EditRestaurantForm restaurant={restaurant} />
                    </details>

                    <form
                      action={archiveRestaurantAction}
                      className="border-line mt-4 border-t pt-3"
                    >
                      <input name="id" type="hidden" value={restaurant.id} />
                      <button
                        className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                        type="submit"
                      >
                        Archivar
                      </button>
                      <p className="text-muted mt-2 text-xs">
                        Deja de aparecer en el sitio, con todas sus ofertas. Nada
                        se borra: puedes desarchivarlo cuando quieras.
                      </p>
                    </form>
                  </article>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      )}

      {archived.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">Archivados</h2>
          <p className="text-muted mt-2 text-sm">
            No se ven en el sitio: ni el restaurante ni sus ofertas. Desarchivar
            los devuelve con sus datos intactos.
          </p>

          <ul className="mt-6 grid items-start gap-5 md:grid-cols-2">
            {archived.map((restaurant) => (
              <li key={restaurant.id}>
                <article className="border-line bg-surface flex flex-col gap-4 rounded-lg border p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="font-medium">{restaurant.name}</p>
                      <p className="text-muted text-xs">
                        {restaurant.category}
                        {spotOf(restaurant) === null
                          ? ""
                          : ` · ${spotOf(restaurant)}`}
                        {" · "}
                        {restaurant.account === null
                          ? "sin cuenta"
                          : `@${restaurant.account}`}
                      </p>
                    </div>

                    <form action={unarchiveRestaurantAction}>
                      <input name="id" type="hidden" value={restaurant.id} />
                      <button
                        className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                        type="submit"
                      >
                        Desarchivar
                      </button>
                    </form>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
