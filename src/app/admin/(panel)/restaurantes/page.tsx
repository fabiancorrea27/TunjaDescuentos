import type { Metadata } from "next";

import {
  archiveRestaurantAction,
  rejectRestaurantAction,
  restoreRestaurantAction,
  unarchiveRestaurantAction,
} from "@/app/admin/actions";
import { CreateRestaurantForm } from "@/app/admin/(panel)/restaurantes/create-restaurant-form";
import { EditRestaurantForm } from "@/app/admin/(panel)/restaurantes/edit-restaurant-form";
import { PendingRestaurantForm } from "@/app/admin/(panel)/restaurantes/pending-restaurant-form";
import { Pagination } from "@/components/pagination";
import { PendingButton } from "@/components/pending-button";
import { formatLongDate } from "@/lib/dates";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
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

function metaOf(restaurant: {
  category: string;
  neighbourhood: string | null;
  zone: string | null;
  account: string | null;
}): string {
  const spot = spotOf(restaurant);
  return `${restaurant.category}${spot === null ? "" : ` · ${spot}`} · ${
    restaurant.account === null ? "sin cuenta" : `@${restaurant.account}`
  }`;
}

function Chevron() {
  return (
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
  );
}

export const metadata: Metadata = {
  title: "Restaurantes",
  robots: { index: false, follow: false },
};

export default async function RestaurantsPage({
  searchParams,
}: PageProps<"/admin/restaurantes">) {
  const params = await searchParams;
  const restaurants = await readOrUnavailable(getCatalogRestaurants);

  const pending =
    restaurants
      ?.filter((restaurant) => restaurant.moderation === "pending")
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()) ?? [];
  const rejected =
    restaurants?.filter((restaurant) => restaurant.moderation === "rejected") ??
    [];
  const approved =
    restaurants?.filter((restaurant) => restaurant.moderation === "approved") ??
    [];
  const live = approved.filter((restaurant) => !restaurant.archived);
  const archived = approved.filter((restaurant) => restaurant.archived);
  const canDownload = live.some((restaurant) => restaurant.account !== null);

  const pendingPage = paginate(
    pending,
    parsePage(params["pagina-pendientes"]),
    ADMIN_PER_PAGE,
  );
  const livePage = paginate(
    live,
    parsePage(params["pagina-directorio"]),
    ADMIN_PER_PAGE,
  );
  const rejectedPage = paginate(
    rejected,
    parsePage(params["pagina-rechazados"]),
    ADMIN_PER_PAGE,
  );
  const archivedPage = paginate(
    archived,
    parsePage(params["pagina-archivados"]),
    ADMIN_PER_PAGE,
  );
  const sectionPages = {
    "pagina-pendientes":
      pendingPage.page > 1 ? String(pendingPage.page) : undefined,
    "pagina-directorio":
      livePage.page > 1 ? String(livePage.page) : undefined,
    "pagina-rechazados":
      rejectedPage.page > 1 ? String(rejectedPage.page) : undefined,
    "pagina-archivados":
      archivedPage.page > 1 ? String(archivedPage.page) : undefined,
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Restaurantes</h1>
        {canDownload ? (
          <a
            className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
            download
            href="/admin/restaurantes/cuentas"
          >
            Descargar cuentas
          </a>
        ) : null}
      </div>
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
        <>
          {pending.length > 0 ? (
            <section className="border-line mt-12 border-t pt-6">
              <h2 className="text-lg font-semibold tracking-tight">
                Propuestos por visitantes
              </h2>
              <p className="text-muted mt-2 text-sm tabular-nums">
                {pending.length === 1
                  ? "Un restaurante esperando revisión."
                  : `${pending.length} restaurantes esperando revisión.`}{" "}
                No aparece en el sitio hasta que lo apruebes.
              </p>

              <ul className="mt-6 grid items-start gap-5 md:grid-cols-2">
                {pendingPage.items.map((restaurant) => (
                  <li key={restaurant.id}>
                    <article className="border-line bg-surface flex flex-col rounded-lg border p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <div className="min-w-0">
                          <p className="font-medium">{restaurant.name}</p>
                          <p className="text-muted text-xs">
                            {metaOf(restaurant)}
                          </p>
                        </div>
                        <p className="text-muted shrink-0 text-xs tabular-nums">
                          Recibido el {formatLongDate(restaurant.createdAt)}
                        </p>
                      </div>

                      <details className="group border-line mt-4 border-t pt-3">
                        <summary className="text-ink hover:bg-canvas inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                          <span className="group-open:hidden">
                            Revisar y aprobar
                          </span>
                          <span className="hidden group-open:inline">
                            Cerrar
                          </span>
                          <Chevron />
                        </summary>

                        <PendingRestaurantForm restaurant={restaurant} />
                      </details>

                      <form
                        action={rejectRestaurantAction}
                        className="border-line mt-4 border-t pt-3"
                      >
                        <input
                          name="id"
                          type="hidden"
                          value={restaurant.id}
                        />
                        <PendingButton
                          className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                          pendingLabel="Rechazando…"
                        >
                          Rechazar
                        </PendingButton>
                        <p className="text-muted mt-2 text-xs">
                          No se publica. Puedes devolverlo a la cola desde
                          «Rechazados».
                        </p>
                      </form>
                    </article>
                  </li>
                ))}
              </ul>

              <Pagination
                buildHref={(page) =>
                  pageHref(
                    "/admin/restaurantes",
                    sectionPages,
                    "pagina-pendientes",
                    page,
                  )
                }
                label="Paginación de restaurantes propuestos"
                page={pendingPage.page}
                totalPages={pendingPage.totalPages}
              />
            </section>
          ) : null}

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
                {livePage.items.map((restaurant) => (
                  <li key={restaurant.id}>
                    <article className="border-line bg-surface flex flex-col rounded-lg border p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <div className="min-w-0">
                          <p className="font-medium">{restaurant.name}</p>
                          <p className="text-muted text-xs">
                            {metaOf(restaurant)}
                          </p>
                        </div>
                        <p className="text-muted shrink-0 text-xs tabular-nums">
                          {restaurant.activeOffers}{" "}
                          {restaurant.activeOffers === 1 ? "oferta" : "ofertas"}
                        </p>
                      </div>

                      <details className="group border-line mt-4 border-t pt-3">
                        <summary className="text-ink hover:bg-canvas inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                          <span className="group-open:hidden">Editar</span>
                          <span className="hidden group-open:inline">
                            Cerrar
                          </span>
                          <Chevron />
                        </summary>

                        <EditRestaurantForm restaurant={restaurant} />
                      </details>

                      <form
                        action={archiveRestaurantAction}
                        className="border-line mt-4 border-t pt-3"
                      >
                        <input
                          name="id"
                          type="hidden"
                          value={restaurant.id}
                        />
                        <PendingButton
                          className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                          pendingLabel="Archivando…"
                        >
                          Archivar
                        </PendingButton>
                        <p className="text-muted mt-2 text-xs">
                          Deja de aparecer en el sitio, con todas sus ofertas.
                          Nada se borra: puedes desarchivarlo cuando quieras.
                        </p>
                      </form>
                    </article>
                  </li>
                ))}
              </ul>
            ) : null}

            <Pagination
              buildHref={(page) =>
                pageHref(
                  "/admin/restaurantes",
                  sectionPages,
                  "pagina-directorio",
                  page,
                )
              }
              label="Paginación del directorio"
              page={livePage.page}
              totalPages={livePage.totalPages}
            />
          </section>

          {rejected.length > 0 ? (
            <section className="mt-14">
              <h2 className="text-lg font-semibold tracking-tight">
                Rechazados
              </h2>
              <p className="text-muted mt-2 text-sm tabular-nums">
                Propuestas que rechazaste. No se ven en el sitio; devolverlas a
                la cola las deja listas para revisar de nuevo.
              </p>

              <ul className="mt-6 grid items-start gap-5 md:grid-cols-2">
                {rejectedPage.items.map((restaurant) => (
                  <li key={restaurant.id}>
                    <article className="border-line bg-surface flex flex-col gap-4 rounded-lg border p-5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <div className="min-w-0">
                          <p className="font-medium">{restaurant.name}</p>
                          <p className="text-muted text-xs">
                            {metaOf(restaurant)}
                          </p>
                        </div>

                        <form action={restoreRestaurantAction}>
                          <input
                            name="id"
                            type="hidden"
                            value={restaurant.id}
                          />
                          <PendingButton
                            className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                            pendingLabel="Devolviendo…"
                          >
                            Devolver a la cola
                          </PendingButton>
                        </form>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>

              <Pagination
                buildHref={(page) =>
                  pageHref(
                    "/admin/restaurantes",
                    sectionPages,
                    "pagina-rechazados",
                    page,
                  )
                }
                label="Paginación de restaurantes rechazados"
                page={rejectedPage.page}
                totalPages={rejectedPage.totalPages}
              />
            </section>
          ) : null}
        </>
      )}

      {archived.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">Archivados</h2>
          <p className="text-muted mt-2 text-sm">
            No se ven en el sitio: ni el restaurante ni sus ofertas. Desarchivar
            los devuelve con sus datos intactos.
          </p>

          <ul className="mt-6 grid items-start gap-5 md:grid-cols-2">
            {archivedPage.items.map((restaurant) => (
              <li key={restaurant.id}>
                <article className="border-line bg-surface flex flex-col gap-4 rounded-lg border p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="font-medium">{restaurant.name}</p>
                      <p className="text-muted text-xs">
                        {metaOf(restaurant)}
                      </p>
                    </div>

                    <form action={unarchiveRestaurantAction}>
                      <input name="id" type="hidden" value={restaurant.id} />
                      <PendingButton
                        className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                        pendingLabel="Desarchivando…"
                      >
                        Desarchivar
                      </PendingButton>
                    </form>
                  </div>
                </article>
              </li>
            ))}
          </ul>

          <Pagination
            buildHref={(page) =>
              pageHref(
                "/admin/restaurantes",
                sectionPages,
                "pagina-archivados",
                page,
              )
            }
            label="Paginación de restaurantes archivados"
            page={archivedPage.page}
            totalPages={archivedPage.totalPages}
          />
        </section>
      ) : null}
    </main>
  );
}
