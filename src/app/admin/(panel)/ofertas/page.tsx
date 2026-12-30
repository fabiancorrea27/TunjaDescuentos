import type { Metadata } from "next";
import Link from "next/link";

import {
  restorePublishedOffer,
  withdrawPublishedOffer,
} from "@/app/admin/actions";
import { EditOfferForm } from "@/app/admin/(panel)/ofertas/edit-offer-form";
import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { PendingButton } from "@/components/pending-button";
import { ToastForm } from "@/components/toast-form";
import { StatusPill } from "@/components/status-pill";
import { formatDay } from "@/lib/dates";
import { getAllCities } from "@/lib/locations/repository";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  getPublishedOffers,
  getWithdrawnOffers,
  type PublishedOffer,
} from "@/lib/moderation/published";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { firstParam, matchesSearch } from "@/lib/search";

export const instant = false;

export const metadata: Metadata = {
  title: "Ofertas publicadas",
  robots: { index: false, follow: false },
};

export default async function PublishedOffers({
  searchParams,
}: PageProps<"/admin/ofertas">) {
  const params = await searchParams;
  const query = firstParam(params.buscar)?.trim() ?? "";
  const data = await readOrUnavailable(() =>
    Promise.all([
      getPublishedOffers(),
      getWithdrawnOffers(),
      getAllCities(),
    ]),
  );

  if (data === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">
          Ofertas publicadas
        </h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudieron leer las ofertas ahora mismo. Inténtalo de nuevo.
        </p>
      </main>
    );
  }

  const [allOffers, withdrawn, cities] = data;
  const rawCity = firstParam(params.ciudad);
  const selectedCity =
    rawCity !== undefined && cities.some((city) => city.id === rawCity)
      ? rawCity
      : undefined;

  // Taken from the offers themselves, so the selector can never point at a name
  // with nothing behind it.
  const restaurants = [
    ...new Map(
      allOffers
        .filter(
          (offer) =>
            selectedCity === undefined || offer.cityId === selectedCity,
        )
        .map((offer) => [
          offer.restaurantId,
          { id: offer.restaurantId, name: offer.restaurantName },
        ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "es"));

  const requested = firstParam(params.restaurante);
  const selected =
    requested !== undefined && restaurants.some((r) => r.id === requested)
      ? requested
      : undefined;

  const matchesQuery = (offer: PublishedOffer): boolean =>
    matchesSearch(
      query,
      offer.title,
      offer.restaurantName,
      offer.cityName,
      offer.description,
      offer.value,
    );
  const matchesCity = (offer: PublishedOffer): boolean =>
    selectedCity === undefined || offer.cityId === selectedCity;
  const matchesRestaurant = (offer: PublishedOffer): boolean =>
    selected === undefined || offer.restaurantId === selected;

  const offers = allOffers.filter(
    (offer) =>
      matchesCity(offer) && matchesQuery(offer) && matchesRestaurant(offer),
  );
  const withdrawnOffers = withdrawn.filter(
    (offer) =>
      matchesCity(offer) && matchesQuery(offer) && matchesRestaurant(offer),
  );
  const selectedName = restaurants.find((r) => r.id === selected)?.name;
  const hasFilters =
    query !== "" || selectedCity !== undefined || selected !== undefined;

  const publishedPage = paginate(
    offers,
    parsePage(params.pagina),
    ADMIN_PER_PAGE,
  );
  const withdrawnPage = paginate(
    withdrawnOffers,
    parsePage(params["pagina-retiradas"]),
    ADMIN_PER_PAGE,
  );

  const description =
    allOffers.length === 0
      ? "No hay ofertas publicadas."
      : offers.length === 0
        ? selected === undefined
          ? query !== ""
            ? "No hay ofertas publicadas con esa búsqueda."
            : "No hay ofertas publicadas."
          : query !== ""
            ? `No hay ofertas publicadas de ${selectedName} con esa búsqueda.`
            : `No hay ofertas publicadas de ${selectedName}.`
        : selected === undefined
          ? query !== ""
            ? `${offers.length} ${
                offers.length === 1
                  ? "oferta publicada"
                  : "ofertas publicadas"
              } con esa búsqueda.`
            : `${allOffers.length} ${
                allOffers.length === 1
                  ? "oferta publicada"
                  : "ofertas publicadas"
              }. Puedes corregir sus datos o retirarla del catálogo.`
          : query !== ""
            ? `${offers.length} ${offers.length === 1 ? "oferta" : "ofertas"} de ${selectedName} con esa búsqueda.`
            : `${offers.length} ${offers.length === 1 ? "oferta" : "ofertas"} de ${selectedName}.`;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1
        className="scroll-mt-4 text-2xl font-semibold tracking-tight"
        id="ofertas-publicadas"
      >
        Ofertas publicadas
      </h1>
      <p className="text-muted mt-2 text-sm tabular-nums">{description}</p>

      <form
        aria-label="Filtrar ofertas publicadas"
        className="border-line mt-6 flex flex-wrap items-end gap-3 border-t pt-5"
        method="get"
      >
        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <label
            className="text-muted text-xs tracking-[0.12em] uppercase"
            htmlFor="ofertas-buscar"
          >
            Buscar
          </label>
          <input
            className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-sm sm:w-64"
            defaultValue={query}
            id="ofertas-buscar"
            name="buscar"
            placeholder="Título, restaurante o valor"
            type="search"
          />
        </div>
        {cities.length > 1 ? (
          <div className="flex w-full flex-col gap-1.5 sm:w-auto">
            <label
              className="text-muted text-xs tracking-[0.12em] uppercase"
              htmlFor="ofertas-ciudad"
            >
              Ciudad
            </label>
            <select
              className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
              defaultValue={selectedCity ?? ""}
              id="ofertas-ciudad"
              name="ciudad"
            >
              <option value="">Todas</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        {restaurants.length > 1 ? (
          <div className="flex w-full flex-col gap-1.5 sm:w-auto">
            <label
              className="text-muted text-xs tracking-[0.12em] uppercase"
              htmlFor="restaurante"
            >
              Restaurante
            </label>
            <select
              className="border-line bg-surface text-ink h-11 w-full min-w-56 rounded-lg border px-3 text-sm sm:w-auto"
              defaultValue={selected ?? ""}
              id="restaurante"
              name="restaurante"
            >
              <option value="">Todos</option>
              {restaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {restaurant.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <button
          className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
          type="submit"
        >
          Filtrar
        </button>
        {hasFilters ? (
          <Link
            className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
            href="/admin/ofertas"
          >
            Quitar filtro
          </Link>
        ) : null}
      </form>

      {allOffers.length > 0 && offers.length === 0 ? (
        <p className="text-muted mt-8 text-sm">
          {selectedName === undefined
            ? "No hay ofertas publicadas con esa búsqueda."
            : query !== ""
              ? `No hay ofertas publicadas de ${selectedName} con esa búsqueda.`
              : `No hay ofertas publicadas de ${selectedName}.`}{" "}
          <Link
            className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
            href="/admin/ofertas"
          >
            Ver todas
          </Link>
        </p>
      ) : null}

      {offers.length > 0 ? (
        <ul className="mt-6">
          {publishedPage.items.map((offer) => (
            <AdminRow key={offer.id}>
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-muted text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
                    {offer.restaurantName} · {offer.cityName}
                  </p>
                  <StatusPill tone="success">Publicada</StatusPill>
                </div>
                <ToastForm
                  action={withdrawPublishedOffer}
                  className="shrink-0"
                  message="Oferta retirada del catálogo."
                >
                  <input name="id" type="hidden" value={offer.id} />
                  <PendingButton
                    className="text-muted hover:text-danger inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                    pendingLabel="Retirando…"
                  >
                    Retirar del catálogo
                  </PendingButton>
                </ToastForm>
              </div>
              <h2 className="mt-1 text-base font-semibold sm:text-lg">
                {offer.title}
              </h2>
              <p className="text-muted mt-1 line-clamp-2 max-w-[70ch] text-sm">
                {offer.description}
              </p>
              <p className="text-muted mt-2 text-xs tabular-nums">
                Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)} ·{" "}
                {offer.value}
              </p>

              <details className="group mt-1">
                <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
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

                <EditOfferForm offer={offer} />
              </details>
            </AdminRow>
          ))}
        </ul>
      ) : null}

      <Pagination
        buildHref={(page) =>
          pageHref(
            "/admin/ofertas",
            {
              buscar: query || undefined,
              ciudad: selectedCity,
              restaurante: selected,
              "pagina-retiradas":
                withdrawnPage.page > 1 ? String(withdrawnPage.page) : undefined,
            },
            "pagina",
            page,
          )
        }
        label="Paginación de ofertas publicadas"
        page={publishedPage.page}
        pageSize={ADMIN_PER_PAGE}
        scrollTargetId="ofertas-publicadas"
        total={publishedPage.total}
        totalPages={publishedPage.totalPages}
      />

      {withdrawnOffers.length > 0 ? (
        <section className="mt-14">
          <h2
            className="scroll-mt-4 text-lg font-semibold tracking-tight"
            id="ofertas-retiradas"
          >
            Retiradas del catálogo
          </h2>
          <p className="text-muted mt-2 text-sm">
            No se ven en el sitio. Restaurar las publica otra vez con sus datos
            intactos.
          </p>

          <ul className="mt-6">
            {withdrawnPage.items.map((offer) => (
              <AdminRow key={offer.id}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-muted text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
                    {offer.restaurantName} · {offer.cityName}
                  </p>
                  <StatusPill tone="neutral">Retirada</StatusPill>
                </div>
                <h3 className="mt-1 font-semibold">{offer.title}</h3>
                <p className="text-muted mt-1 text-xs tabular-nums">
                  Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)} ·{" "}
                  {offer.value}
                </p>

                <ToastForm
                  action={restorePublishedOffer}
                  className="mt-3"
                  message="Oferta restaurada."
                >
                  <input name="id" type="hidden" value={offer.id} />
                  <PendingButton
                    className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                    pendingLabel="Restaurando…"
                  >
                    Restaurar
                  </PendingButton>
                </ToastForm>
              </AdminRow>
            ))}
          </ul>

          <Pagination
            buildHref={(page) =>
              pageHref(
                "/admin/ofertas",
                {
                  buscar: query || undefined,
                  ciudad: selectedCity,
                  restaurante: selected,
                  pagina:
                    publishedPage.page > 1
                      ? String(publishedPage.page)
                      : undefined,
                },
                "pagina-retiradas",
                page,
              )
            }
            label="Paginación de ofertas retiradas"
            page={withdrawnPage.page}
            pageSize={ADMIN_PER_PAGE}
            scrollTargetId="ofertas-retiradas"
            total={withdrawnPage.total}
            totalPages={withdrawnPage.totalPages}
          />
        </section>
      ) : null}
    </main>
  );
}
