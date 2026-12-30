import type { Metadata } from "next";
import Link from "next/link";

import {
  archiveRestaurantAction,
  rejectRestaurantAction,
  restoreRestaurantAction,
  unarchiveRestaurantAction,
} from "@/app/admin/actions";
import { CreateRestaurantForm } from "@/app/admin/(panel)/restaurantes/create-restaurant-form";
import { EditRestaurantForm } from "@/app/admin/(panel)/restaurantes/edit-restaurant-form";
import { PendingRestaurantForm } from "@/app/admin/(panel)/restaurantes/pending-restaurant-form";
import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { PendingButton } from "@/components/pending-button";
import { ToastForm } from "@/components/toast-form";
import { StatusPill } from "@/components/status-pill";
import { formatLongDate } from "@/lib/dates";
import { getLocationCatalogOptions } from "@/lib/locations/repository";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { RESTAURANT_CATEGORIES } from "@/lib/restaurants/options";
import {
  getCatalogRestaurants,
  type CatalogRestaurant,
} from "@/lib/restaurants/repository";
import { firstParam, matchesSearch } from "@/lib/search";

export const instant = false;

const estadoOptions = [
  { value: "", label: "Todos" },
  { value: "pendientes", label: "Pendientes" },
  { value: "directorio", label: "En el directorio" },
  { value: "rechazados", label: "Rechazados" },
  { value: "archivados", label: "Archivados" },
] as const;

// The panel reads the same label the public cards show: the neighbourhood, with
// the filter zone only standing in for rows saved before the list existed.
function spotOf(restaurant: {
  neighbourhood: string | null;
  neighbourhoodLabel: string | null;
  zone: string | null;
  zoneLabel: string | null;
}): string | null {
  return (
    restaurant.neighbourhoodLabel ?? restaurant.zoneLabel ?? restaurant.zone
  );
}

function metaOf(restaurant: {
  category: string;
  cityName: string;
  neighbourhood: string | null;
  neighbourhoodLabel: string | null;
  zone: string | null;
  zoneLabel: string | null;
  account: string | null;
}): string {
  const spot = spotOf(restaurant);
  return `${restaurant.category}${spot === null ? "" : ` · ${spot}`} · ${
    restaurant.cityName
  } · ${restaurant.account === null ? "sin cuenta" : `@${restaurant.account}`}`;
}

function matchesEstado(restaurant: CatalogRestaurant, estado: string): boolean {
  switch (estado) {
    case "pendientes":
      return restaurant.moderation === "pending";
    case "directorio":
      return restaurant.moderation === "approved" && !restaurant.archived;
    case "rechazados":
      return restaurant.moderation === "rejected";
    case "archivados":
      return restaurant.moderation === "approved" && restaurant.archived;
    default:
      return true;
  }
}

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.charAt(0) ?? "";
  const second = words[1]?.charAt(0) ?? "";
  return `${first}${second}`.toLocaleUpperCase("es") || "?";
}

function RestaurantAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-ink/5 text-ink flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
    >
      {initialsOf(name)}
    </span>
  );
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
  const loaded = await readOrUnavailable(async () => {
    const [restaurants, locations] = await Promise.all([
      getCatalogRestaurants(),
      getLocationCatalogOptions(),
    ]);
    return { restaurants, locations };
  });
  const restaurants = loaded?.restaurants ?? null;
  const locations = loaded?.locations ?? { cities: [] };
  const query = firstParam(params.buscar)?.trim() ?? "";

  const rawCity = firstParam(params.ciudad);
  const selectedCity =
    rawCity !== undefined && locations.cities.some((city) => city.id === rawCity)
      ? rawCity
      : undefined;
  const rawCategory = firstParam(params.categoria);
  const selectedCategory =
    rawCategory !== undefined &&
    RESTAURANT_CATEGORIES.some((option) => option.value === rawCategory)
      ? rawCategory
      : undefined;
  const rawEstado = firstParam(params.estado);
  const selectedEstado = estadoOptions.some(
    (option) => option.value === rawEstado,
  )
    ? (rawEstado ?? "")
    : "";
  const hasFilters =
    query !== "" ||
    selectedCity !== undefined ||
    selectedCategory !== undefined ||
    selectedEstado !== "";

  const matchesFilters = (restaurant: CatalogRestaurant): boolean =>
    matchesSearch(
      query,
      restaurant.name,
      restaurant.account,
      restaurant.category,
      restaurant.neighbourhood,
      restaurant.zone,
      restaurant.cityName,
    ) &&
    (selectedCity === undefined || restaurant.cityId === selectedCity) &&
    (selectedCategory === undefined ||
      restaurant.category === selectedCategory) &&
    (selectedEstado === "" || matchesEstado(restaurant, selectedEstado));

  const canDownload = (restaurants ?? []).some(
    (restaurant) =>
      restaurant.moderation === "approved" &&
      !restaurant.archived &&
      restaurant.account !== null,
  );
  const filtered = (restaurants ?? []).filter(matchesFilters);
  const pending = filtered
    .filter((restaurant) => restaurant.moderation === "pending")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const rejected = filtered.filter(
    (restaurant) => restaurant.moderation === "rejected",
  );
  const approved = filtered.filter(
    (restaurant) => restaurant.moderation === "approved",
  );
  const live = approved.filter((restaurant) => !restaurant.archived);
  const archived = approved.filter((restaurant) => restaurant.archived);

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
    buscar: query || undefined,
    ciudad: selectedCity,
    categoria: selectedCategory,
    estado: selectedEstado || undefined,
    "pagina-pendientes":
      pendingPage.page > 1 ? String(pendingPage.page) : undefined,
    "pagina-directorio":
      livePage.page > 1 ? String(livePage.page) : undefined,
    "pagina-rechazados":
      rejectedPage.page > 1 ? String(rejectedPage.page) : undefined,
    "pagina-archivados":
      archivedPage.page > 1 ? String(archivedPage.page) : undefined,
  };

  const showPending = selectedEstado === "" || selectedEstado === "pendientes";
  const showLive = selectedEstado === "" || selectedEstado === "directorio";
  const showRejected =
    selectedEstado === "" || selectedEstado === "rechazados";
  const showArchived = selectedEstado === "" || selectedEstado === "archivados";
  const hasMatches = filtered.length > 0;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Restaurantes</h1>
        {canDownload ? (
          <a
            className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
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

      <details className="group mt-8 max-w-2xl">
        <summary className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-4 text-sm font-medium transition-[background-color] [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Agregar restaurante</span>
          <span className="hidden group-open:inline">Cerrar formulario</span>
          <Chevron />
        </summary>
        <div className="mt-5">
          <CreateRestaurantForm locations={locations.cities} />
        </div>
      </details>

      {restaurants === null ? (
        <p className="text-muted mt-10 text-sm" role="alert">
          No se pudo leer el directorio ahora mismo. Inténtalo de nuevo.
        </p>
      ) : (
        <>
          <form
            aria-label="Filtrar restaurantes"
            className="border-line mt-8 flex flex-wrap items-end gap-3 border-t pt-5"
            method="get"
          >
            <div className="flex w-full flex-col gap-1.5 sm:w-auto">
              <label
                className="text-muted text-xs tracking-[0.12em] uppercase"
                htmlFor="restaurantes-buscar"
              >
                Buscar
              </label>
              <input
                className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-sm sm:w-64"
                defaultValue={query}
                id="restaurantes-buscar"
                name="buscar"
                placeholder="Nombre, cuenta o categoría"
                type="search"
              />
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-auto">
              <label
                className="text-muted text-xs tracking-[0.12em] uppercase"
                htmlFor="restaurantes-ciudad"
              >
                Ciudad
              </label>
              <select
                className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
                defaultValue={selectedCity ?? ""}
                id="restaurantes-ciudad"
                name="ciudad"
              >
                <option value="">Todas</option>
                {locations.cities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {city.name}
                    {city.archived ? " (archivada)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-auto">
              <label
                className="text-muted text-xs tracking-[0.12em] uppercase"
                htmlFor="restaurantes-categoria"
              >
                Categoría
              </label>
              <select
                className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
                defaultValue={selectedCategory ?? ""}
                id="restaurantes-categoria"
                name="categoria"
              >
                <option value="">Todas</option>
                {RESTAURANT_CATEGORIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex w-full flex-col gap-1.5 sm:w-auto">
              <label
                className="text-muted text-xs tracking-[0.12em] uppercase"
                htmlFor="restaurantes-estado"
              >
                Estado
              </label>
              <select
                className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
                defaultValue={selectedEstado}
                id="restaurantes-estado"
                name="estado"
              >
                {estadoOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
              type="submit"
            >
              Filtrar
            </button>
            {hasFilters ? (
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                href="/admin/restaurantes"
              >
                Quitar filtros
              </Link>
            ) : null}
          </form>

          {hasFilters && !hasMatches ? (
            <p className="text-muted mt-8 text-sm">
              No hay restaurantes con esos filtros.{" "}
              <Link
                className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
                href="/admin/restaurantes"
              >
                Ver todos
              </Link>
            </p>
          ) : (
            <>
              {showPending && pending.length > 0 ? (
                <section className="border-line mt-10 border-t pt-6">
                  <h2
                    className="scroll-mt-4 text-lg font-semibold tracking-tight"
                    id="restaurantes-pendientes"
                  >
                    Propuestos por visitantes
                  </h2>
                  <p className="text-muted mt-2 text-sm tabular-nums">
                    {pending.length === 1
                      ? "Un restaurante esperando revisión."
                      : `${pending.length} restaurantes esperando revisión.`}{" "}
                    No aparece en el sitio hasta que lo apruebes. Rechazarlo no
                    lo publica y se puede devolver desde «Rechazados».
                  </p>

                  <div
                    aria-hidden="true"
                    className="text-muted mt-6 hidden px-3 pb-1 text-[0.6875rem] font-medium tracking-[0.12em] uppercase sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6 sm:px-4"
                  >
                    <span>Restaurante</span>
                    <span>Recibido</span>
                  </div>

                  <ul>
                    {pendingPage.items.map((restaurant) => (
                      <AdminRow key={restaurant.id}>
                        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                          <div className="flex min-w-0 gap-3">
                            <RestaurantAvatar name={restaurant.name} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="font-medium">
                                  {restaurant.name}
                                </p>
                                <StatusPill tone="warning">
                                  Pendiente
                                </StatusPill>
                              </div>
                              <p className="text-muted mt-0.5 text-xs">
                                {metaOf(restaurant)}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:justify-end">
                            <p className="text-muted text-xs tabular-nums">
                              Recibido el {formatLongDate(restaurant.createdAt)}
                            </p>
                            <ToastForm
                              action={rejectRestaurantAction}
                              className="shrink-0"
                              message="Restaurante rechazado."
                            >
                              <input
                                name="id"
                                type="hidden"
                                value={restaurant.id}
                              />
                              <PendingButton
                                className="text-muted hover:text-danger inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                                pendingLabel="Rechazando…"
                              >
                                Rechazar
                              </PendingButton>
                            </ToastForm>
                          </div>
                        </div>

                        <details className="group mt-1 sm:pl-12">
                          <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
                            <span className="group-open:hidden">
                              Revisar y aprobar
                            </span>
                            <span className="hidden group-open:inline">
                              Cerrar
                            </span>
                            <Chevron />
                          </summary>

                          <PendingRestaurantForm
                            locations={locations.cities}
                            restaurant={restaurant}
                          />
                        </details>
                      </AdminRow>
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
                    pageSize={ADMIN_PER_PAGE}
                    scrollTargetId="restaurantes-pendientes"
                    total={pendingPage.total}
                    totalPages={pendingPage.totalPages}
                  />
                </section>
              ) : null}

              {showLive && (live.length > 0 || !hasFilters) ? (
                <section className="border-line mt-10 border-t pt-6">
                  <h2
                    className="scroll-mt-4 text-lg font-semibold tracking-tight"
                    id="restaurantes-directorio"
                  >
                    En el directorio
                  </h2>
                  <p className="text-muted mt-2 text-sm">
                    {live.length === 0
                      ? "Todavía no hay restaurantes."
                      : `${live.length} ${
                          live.length === 1
                            ? "restaurante"
                            : "restaurantes"
                        }. Sin cuenta de Instagram, el scraper no puede asignarle ofertas. Archivar lo oculta del sitio con sus ofertas; nada se borra y se puede desarchivar.`}
                  </p>

                  {live.length > 0 ? (
                    <>
                      <div
                        aria-hidden="true"
                        className="text-muted mt-6 hidden px-3 pb-1 text-[0.6875rem] font-medium tracking-[0.12em] uppercase sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6 sm:px-4"
                      >
                        <span>Restaurante</span>
                        <span>Ofertas</span>
                      </div>
                      <ul>
                        {livePage.items.map((restaurant) => (
                          <AdminRow key={restaurant.id}>
                            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
                              <div className="flex min-w-0 gap-3">
                                <RestaurantAvatar name={restaurant.name} />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <p className="font-medium">
                                      {restaurant.name}
                                    </p>
                                    <StatusPill tone="success">
                                      Publicado
                                    </StatusPill>
                                  </div>
                                  <p className="text-muted mt-0.5 text-xs">
                                    {metaOf(restaurant)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 sm:justify-end">
                                <p className="text-muted text-xs tabular-nums">
                                  {restaurant.activeOffers}{" "}
                                  {restaurant.activeOffers === 1
                                    ? "oferta"
                                    : "ofertas"}
                                </p>
                                <ToastForm
                                  action={archiveRestaurantAction}
                                  className="shrink-0"
                                  message="Restaurante archivado."
                                >
                                  <input
                                    name="id"
                                    type="hidden"
                                    value={restaurant.id}
                                  />
                                  <PendingButton
                                    className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                                    pendingLabel="Archivando…"
                                  >
                                    Archivar
                                  </PendingButton>
                                </ToastForm>
                              </div>
                            </div>

                            <details className="group mt-1 sm:pl-12">
                              <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
                                <span className="group-open:hidden">
                                  Editar
                                </span>
                                <span className="hidden group-open:inline">
                                  Cerrar
                                </span>
                                <Chevron />
                              </summary>

                              <EditRestaurantForm
                                locations={locations.cities}
                                restaurant={restaurant}
                              />
                            </details>
                          </AdminRow>
                        ))}
                      </ul>
                    </>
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
                    pageSize={ADMIN_PER_PAGE}
                    scrollTargetId="restaurantes-directorio"
                    total={livePage.total}
                    totalPages={livePage.totalPages}
                  />
                </section>
              ) : null}

              {showRejected && rejected.length > 0 ? (
                <section className="mt-12">
                  <h2
                    className="scroll-mt-4 text-lg font-semibold tracking-tight"
                    id="restaurantes-rechazados"
                  >
                    Rechazados
                  </h2>
                  <p className="text-muted mt-2 text-sm tabular-nums">
                    Propuestas que rechazaste. No se ven en el sitio; devolverlas
                    a la cola las deja listas para revisar de nuevo.
                  </p>

                  <ul className="mt-6">
                    {rejectedPage.items.map((restaurant) => (
                      <AdminRow key={restaurant.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex min-w-0 gap-3">
                            <RestaurantAvatar name={restaurant.name} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="font-medium">
                                  {restaurant.name}
                                </p>
                                <StatusPill tone="danger">
                                  Rechazado
                                </StatusPill>
                              </div>
                              <p className="text-muted mt-0.5 text-xs">
                                {metaOf(restaurant)}
                              </p>
                            </div>
                          </div>

                          <ToastForm
                            action={restoreRestaurantAction}
                            message="Restaurante devuelto a la cola."
                          >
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
                          </ToastForm>
                        </div>
                      </AdminRow>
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
                    pageSize={ADMIN_PER_PAGE}
                    scrollTargetId="restaurantes-rechazados"
                    total={rejectedPage.total}
                    totalPages={rejectedPage.totalPages}
                  />
                </section>
              ) : null}

              {showArchived && archived.length > 0 ? (
                <section className="mt-12">
                  <h2
                    className="scroll-mt-4 text-lg font-semibold tracking-tight"
                    id="restaurantes-archivados"
                  >
                    Archivados
                  </h2>
                  <p className="text-muted mt-2 text-sm">
                    No se ven en el sitio: ni el restaurante ni sus ofertas.
                    Desarchivar los devuelve con sus datos intactos.
                  </p>

                  <ul className="mt-6">
                    {archivedPage.items.map((restaurant) => (
                      <AdminRow key={restaurant.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex min-w-0 gap-3">
                            <RestaurantAvatar name={restaurant.name} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <p className="font-medium">
                                  {restaurant.name}
                                </p>
                                <StatusPill tone="neutral">
                                  Archivado
                                </StatusPill>
                              </div>
                              <p className="text-muted mt-0.5 text-xs">
                                {metaOf(restaurant)}
                              </p>
                            </div>
                          </div>

                          <ToastForm
                            action={unarchiveRestaurantAction}
                            message="Restaurante desarchivado."
                          >
                            <input
                              name="id"
                              type="hidden"
                              value={restaurant.id}
                            />
                            <PendingButton
                              className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                              pendingLabel="Desarchivando…"
                            >
                              Desarchivar
                            </PendingButton>
                          </ToastForm>
                        </div>
                      </AdminRow>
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
                    pageSize={ADMIN_PER_PAGE}
                    scrollTargetId="restaurantes-archivados"
                    total={archivedPage.total}
                    totalPages={archivedPage.totalPages}
                  />
                </section>
              ) : null}
            </>
          )}
        </>
      )}
    </main>
  );
}
