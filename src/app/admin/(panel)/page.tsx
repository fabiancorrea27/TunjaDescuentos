import type { Metadata } from "next";

import { moderateOffer } from "@/app/admin/actions";
import { EditOfferForm } from "@/app/admin/(panel)/ofertas/edit-offer-form";
import { Pagination } from "@/components/pagination";
import { readOrUnavailable } from "@/lib/offers/read";
import { getPendingOffers } from "@/lib/moderation/queue";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";

export const instant = false;

export const metadata: Metadata = {
  title: "Cola de moderación",
  robots: { index: false, follow: false },
};

export default async function ModerationQueue({
  searchParams,
}: PageProps<"/admin">) {
  const params = await searchParams;
  const offers = await readOrUnavailable(getPendingOffers);

  if (offers === null) {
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

  const queue = paginate(
    offers,
    parsePage(params.pagina),
    ADMIN_PER_PAGE,
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Cola de moderación
      </h1>
      <p className="text-muted mt-2 text-sm">
        {offers.length === 0
          ? "No hay ofertas pendientes."
          : `${offers.length} ${
              offers.length === 1 ? "oferta pendiente" : "ofertas pendientes"
            }, de la más antigua a la más reciente.`}
      </p>

      {offers.length > 0 ? (
        <ul className="mt-8 grid gap-0">
          {queue.items.map((offer) => (
            <li
              className="border-line border-b py-5 first:border-t"
              key={offer.id}
            >
              <p className="text-muted text-[0.625rem] tracking-[0.08em] uppercase">
                {offer.restaurantName}
              </p>
              {offer.needsReview ? (
                <p className="text-danger mt-1 text-xs font-medium">
                  Borrador: la extracción no alcanzó a completarla. Revísala
                  antes de aprobar.
                </p>
              ) : null}
              <h2 className="mt-1 text-lg font-semibold">{offer.title}</h2>
              <p className="text-muted mt-2 max-w-[70ch] line-clamp-2 text-sm">
                {offer.description}
              </p>
              <p className="text-muted mt-2 text-xs">
                {offer.value} · Publicada el {offer.publishedAt} · Vigencia del{" "}
                {offer.validFrom} al {offer.validTo} · Origen {offer.source} ·
                Confianza {(offer.confidence * 100).toFixed(0)}%
              </p>

              <details className="group border-line mt-4 border-t pt-3">
                <summary className="text-ink hover:bg-canvas inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">Editar antes de decidir</span>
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

              <div className="mt-4 flex flex-wrap gap-3">
                <form action={moderateOffer}>
                  <input name="id" type="hidden" value={offer.id} />
                  <input name="decision" type="hidden" value="approved" />
                  <button
                    className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                    type="submit"
                  >
                    Aprobar
                  </button>
                </form>

                <form action={moderateOffer}>
                  <input name="id" type="hidden" value={offer.id} />
                  <input name="decision" type="hidden" value="rejected" />
                  <button
                    className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                    type="submit"
                  >
                    Rechazar
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <Pagination
        buildHref={(page) => pageHref("/admin", {}, "pagina", page)}
        label="Paginación de la cola de moderación"
        page={queue.page}
        totalPages={queue.totalPages}
      />
    </main>
  );
}
