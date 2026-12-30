import type { Metadata } from "next";
import Link from "next/link";

import { moderateOffer } from "@/app/admin/actions";
import { EditOfferForm } from "@/app/admin/(panel)/ofertas/edit-offer-form";
import { RejectOfferDialog } from "@/app/admin/(panel)/reject-offer-dialog";
import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { PendingButton } from "@/components/pending-button";
import { ToastForm } from "@/components/toast-form";
import { StatusPill } from "@/components/status-pill";
import { readOrUnavailable } from "@/lib/offers/read";
import { getAllCities } from "@/lib/locations/repository";
import { getPendingOffers } from "@/lib/moderation/queue";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { firstParam, matchesSearch } from "@/lib/search";

export const instant = false;

export const metadata: Metadata = {
  title: "Cola de moderación",
  robots: { index: false, follow: false },
};

export default async function ModerationQueue({
  searchParams,
}: PageProps<"/admin">) {
  const params = await searchParams;
  const query = firstParam(params.buscar)?.trim() ?? "";
  const loaded = await readOrUnavailable(async () => {
    const [offers, cities] = await Promise.all([
      getPendingOffers(),
      getAllCities(),
    ]);
    return { offers, cities };
  });

  if (loaded === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">
          Cola de moderación
        </h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudo leer la cola ahora mismo. Inténtalo de nuevo.
        </p>
      </main>
    );
  }

  const { offers: allOffers, cities } = loaded;
  const rawCity = firstParam(params.ciudad);
  const selectedCity =
    rawCity !== undefined && cities.some((city) => city.id === rawCity)
      ? rawCity
      : undefined;
  const selectedCityName = cities.find((city) => city.id === selectedCity)?.name;
  const hasFilters = query !== "" || selectedCity !== undefined;

  const offers = allOffers.filter(
    (offer) =>
      (selectedCity === undefined || offer.cityId === selectedCity) &&
      matchesSearch(
        query,
        offer.title,
        offer.restaurantName,
        offer.cityName,
        offer.description,
        offer.value,
      ),
  );
  const queue = paginate(offers, parsePage(params.pagina), ADMIN_PER_PAGE);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1
        className="scroll-mt-4 text-2xl font-semibold tracking-tight"
        id="cola-moderacion"
      >
        Cola de moderación
      </h1>
      <p className="text-muted mt-2 text-sm tabular-nums">
        {allOffers.length === 0
          ? "No hay ofertas pendientes."
          : offers.length === 0
            ? "Ninguna oferta pendiente coincide con los filtros."
            : hasFilters
              ? `${offers.length} ${
                  offers.length === 1
                    ? "oferta pendiente"
                    : "ofertas pendientes"
                }${selectedCityName === undefined ? "" : ` en ${selectedCityName}`}${
                  query === "" ? "" : ` con «${query}»`
                }.`
              : `${offers.length} ${
                  offers.length === 1
                    ? "oferta pendiente"
                    : "ofertas pendientes"
                }, de la más antigua a la más reciente.`}
      </p>

      {allOffers.length > 0 ? (
        <form
          aria-label="Filtrar cola de moderación"
          className="border-line mt-6 flex flex-wrap items-end gap-3 border-t pt-5"
          method="get"
        >
          <div className="flex w-full flex-col gap-1.5 sm:w-auto">
            <label
              className="text-muted text-xs tracking-[0.12em] uppercase"
              htmlFor="cola-buscar"
            >
              Buscar
            </label>
            <input
              className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-sm sm:w-64"
              defaultValue={query}
              id="cola-buscar"
              name="buscar"
              placeholder="Título, restaurante o valor"
              type="search"
            />
          </div>
          {cities.length > 1 ? (
            <div className="flex w-full flex-col gap-1.5 sm:w-auto">
              <label
                className="text-muted text-xs tracking-[0.12em] uppercase"
                htmlFor="cola-ciudad"
              >
                Ciudad
              </label>
              <select
                className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
                defaultValue={selectedCity ?? ""}
                id="cola-ciudad"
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
          <button
            className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
            type="submit"
          >
            Filtrar
          </button>
          {hasFilters ? (
            <Link
              className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              href="/admin"
            >
              Quitar filtros
            </Link>
          ) : null}
        </form>
      ) : null}

      {offers.length > 0 ? (
        <ul className="mt-6">
          {queue.items.map((offer) => (
            <AdminRow key={offer.id}>
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-muted text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
                    {offer.restaurantName} · {offer.cityName}
                  </p>
                  <StatusPill tone="warning">Pendiente</StatusPill>
                  {offer.needsReview ? (
                    <StatusPill tone="danger">Borrador</StatusPill>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <ToastForm
                    action={moderateOffer}
                    message="Oferta aprobada."
                  >
                    <input name="id" type="hidden" value={offer.id} />
                    <input name="decision" type="hidden" value="approved" />
                    <PendingButton
                      className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                      pendingLabel="Aprobando…"
                    >
                      Aprobar
                    </PendingButton>
                  </ToastForm>

                  <RejectOfferDialog
                    offerId={offer.id}
                    offerTitle={offer.title}
                  />
                </div>
              </div>
              {offer.needsReview ? (
                <p className="text-danger mt-1 text-xs font-medium">
                  La extracción no alcanzó a completarla. Revísala antes de
                  aprobar.
                </p>
              ) : null}
              <h2 className="mt-1 text-base font-semibold sm:text-lg">
                {offer.title}
              </h2>
              <p className="text-muted mt-1 max-w-[70ch] line-clamp-2 text-sm">
                {offer.description}
              </p>
              <p className="text-muted mt-2 text-xs tabular-nums">
                {offer.value} · Publicada el {offer.publishedAt} · Vigencia del{" "}
                {offer.validFrom} al {offer.validTo} · Origen {offer.source} ·
                Confianza {(offer.confidence * 100).toFixed(0)}%
              </p>

              <details className="group mt-2">
                <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">
                    Editar antes de decidir
                  </span>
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
            "/admin",
            {
              buscar: query || undefined,
              ciudad: selectedCity,
            },
            "pagina",
            page,
          )
        }
        label="Paginación de la cola de moderación"
        page={queue.page}
        pageSize={ADMIN_PER_PAGE}
        scrollTargetId="cola-moderacion"
        total={queue.total}
        totalPages={queue.totalPages}
      />
    </main>
  );
}
