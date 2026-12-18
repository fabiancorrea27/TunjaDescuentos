import type { Metadata } from "next";

import {
  restorePublishedOffer,
  withdrawPublishedOffer,
} from "@/app/admin/actions";
import { EditOfferForm } from "@/app/admin/(panel)/ofertas/edit-offer-form";
import { Pagination } from "@/components/pagination";
import { PendingButton } from "@/components/pending-button";
import { formatDay } from "@/lib/dates";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  getPublishedOffers,
  getWithdrawnOffers,
} from "@/lib/moderation/published";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";

export const instant = false;

export const metadata: Metadata = {
  title: "Ofertas publicadas",
  robots: { index: false, follow: false },
};

export default async function PublishedOffers({ searchParams }: PageProps<"/admin/ofertas">) {
  const params = await searchParams;
  const data = await readOrUnavailable(() =>
    Promise.all([getPublishedOffers(), getWithdrawnOffers()]),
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

  const [allOffers, withdrawn] = data;

  // Taken from the offers themselves, so the selector can never point at a name
  // with nothing behind it.
  const restaurants = [
    ...new Map(
      allOffers.map((offer) => [
        offer.restaurantId,
        { id: offer.restaurantId, name: offer.restaurantName },
      ]),
    ).values(),
  ].sort((a, b) => a.name.localeCompare(b.name, "es"));

  const requested = Array.isArray(params.restaurante)
    ? params.restaurante[0]
    : params.restaurante;
  const selected =
    requested !== undefined && restaurants.some((r) => r.id === requested)
      ? requested
      : undefined;

  const offers =
    selected === undefined
      ? allOffers
      : allOffers.filter((offer) => offer.restaurantId === selected);

  const selectedName = restaurants.find((r) => r.id === selected)?.name;

  const publishedPage = paginate(
    offers,
    parsePage(params.pagina),
    ADMIN_PER_PAGE,
  );
  const withdrawnPage = paginate(
    withdrawn,
    parsePage(params["pagina-retiradas"]),
    ADMIN_PER_PAGE,
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Ofertas publicadas
      </h1>
      <p className="text-muted mt-2 text-sm tabular-nums">
        {allOffers.length === 0
          ? "No hay ofertas publicadas."
          : selected === undefined
            ? `${allOffers.length} ${
                allOffers.length === 1 ? "oferta publicada" : "ofertas publicadas"
              }. Puedes corregir sus datos o retirarla del catálogo.`
            : `${offers.length} ${
                offers.length === 1 ? "oferta" : "ofertas"
              } de ${selectedName}.`}
      </p>

      {restaurants.length > 1 ? (
        <form className="border-line mt-6 flex flex-wrap items-end gap-3 border-t pt-5" method="get">
          <div className="flex flex-col gap-1.5">
            <label className="text-muted text-xs tracking-[0.12em] uppercase" htmlFor="restaurante">
              Restaurante
            </label>
            <select
              className="border-line bg-surface text-ink h-11 min-w-56 rounded-lg border px-3 text-sm"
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
          <button
            className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
            type="submit"
          >
            Filtrar
          </button>
          {selected !== undefined ? (
            <a
              className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              href="/admin/ofertas"
            >
              Quitar filtro
            </a>
          ) : null}
        </form>
      ) : null}

      {allOffers.length > 0 && offers.length === 0 ? (
        <p className="text-muted mt-8 text-sm">
          No hay ofertas publicadas de {selectedName}.{" "}
          <a
            className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
            href="/admin/ofertas"
          >
            Ver todas
          </a>
        </p>
      ) : null}

      {offers.length > 0 ? (
        <ul className="mt-8 grid gap-0 md:grid-cols-2 md:gap-x-12">
          {publishedPage.items.map((offer) => (
            <li
              className="border-line flex flex-col border-b py-5 md:[&:nth-child(2)]:border-t md:[&:first-child]:border-t"
              key={offer.id}
            >
              <p className="text-muted text-[0.625rem] tracking-[0.08em] uppercase">
                {offer.restaurantName}
              </p>
              <h2 className="mt-1 text-lg font-semibold">{offer.title}</h2>
              <p className="text-muted mt-1 line-clamp-2 max-w-[70ch] text-sm">
                {offer.description}
              </p>
              <p className="text-muted mt-3 text-xs tabular-nums">
                Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)} ·{" "}
                {offer.value}
              </p>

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

                <EditOfferForm offer={offer} />
              </details>

              <form
                action={withdrawPublishedOffer}
                className="border-line mt-auto border-t pt-3"
              >
                <input name="id" type="hidden" value={offer.id} />
                <PendingButton
                  className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                  pendingLabel="Retirando…"
                >
                  Retirar del catálogo
                </PendingButton>
              </form>
            </li>
          ))}
        </ul>
      ) : null}

      <Pagination
        buildHref={(page) =>
          pageHref(
            "/admin/ofertas",
            {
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
        totalPages={publishedPage.totalPages}
      />

      {withdrawn.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">
            Retiradas del catálogo
          </h2>
          <p className="text-muted mt-2 text-sm">
            No se ven en el sitio. Restaurar las publica otra vez con sus datos
            intactos.
          </p>

          <ul className="mt-6 grid gap-0 md:grid-cols-2 md:gap-x-12">
            {withdrawnPage.items.map((offer) => (
              <li
                className="border-line border-b py-4 md:[&:nth-child(2)]:border-t md:[&:first-child]:border-t"
                key={offer.id}
              >
                <p className="text-muted text-[0.625rem] tracking-[0.08em] uppercase">
                  {offer.restaurantName}
                </p>
                <h3 className="mt-1 font-semibold">{offer.title}</h3>
                <p className="text-muted mt-1 text-xs tabular-nums">
                  Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)}
                </p>

                <form action={restorePublishedOffer} className="mt-4">
                  <input name="id" type="hidden" value={offer.id} />
                  <PendingButton
                    className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                    pendingLabel="Restaurando…"
                  >
                    Restaurar
                  </PendingButton>
                </form>
              </li>
            ))}
          </ul>

          <Pagination
            buildHref={(page) =>
              pageHref(
                "/admin/ofertas",
                {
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
            totalPages={withdrawnPage.totalPages}
          />
        </section>
      ) : null}
    </main>
  );
}
