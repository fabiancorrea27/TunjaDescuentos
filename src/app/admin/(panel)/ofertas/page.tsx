import type { Metadata } from "next";

import {
  restorePublishedOffer,
  withdrawPublishedOffer,
} from "@/app/admin/actions";
import { EditOfferForm } from "@/app/admin/(panel)/ofertas/edit-offer-form";
import { formatDay } from "@/lib/dates";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  getPublishedOffers,
  getWithdrawnOffers,
} from "@/lib/moderation/published";

export const instant = false;

export const metadata: Metadata = {
  title: "Ofertas publicadas",
  robots: { index: false, follow: false },
};

export default async function PublishedOffers() {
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

  const [offers, withdrawn] = data;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Ofertas publicadas
      </h1>
      <p className="text-muted mt-2 text-sm">
        {offers.length === 0
          ? "No hay ofertas publicadas."
          : `${offers.length} ${
              offers.length === 1 ? "oferta publicada" : "ofertas publicadas"
            }. Puedes corregir sus datos o retirarla del catálogo.`}
      </p>

      {offers.length > 0 ? (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <li
              className="border-line bg-surface flex flex-col rounded-xl border p-5"
              key={offer.id}
            >
              <p className="text-muted text-xs tracking-wide uppercase">
                {offer.restaurantName}
              </p>
              <h2 className="mt-1 text-lg font-semibold">{offer.title}</h2>
              <p className="text-muted mt-1 line-clamp-2 text-sm">
                {offer.description}
              </p>
              <p className="text-muted mt-3 text-xs">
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
                <button
                  className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-4 text-sm"
                  type="submit"
                >
                  Retirar del catálogo
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}

      {withdrawn.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-lg font-semibold tracking-tight">
            Retiradas del catálogo
          </h2>
          <p className="text-muted mt-2 text-sm">
            No se ven en el sitio. Restaurar las publica otra vez con sus datos
            intactos.
          </p>

          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {withdrawn.map((offer) => (
              <li
                className="border-line rounded-xl border border-dashed p-5"
                key={offer.id}
              >
                <p className="text-muted text-xs tracking-wide uppercase">
                  {offer.restaurantName}
                </p>
                <h3 className="mt-1 font-semibold">{offer.title}</h3>
                <p className="text-muted mt-1 text-xs">
                  Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)}
                </p>

                <form action={restorePublishedOffer} className="mt-4">
                  <input name="id" type="hidden" value={offer.id} />
                  <button
                    className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                    type="submit"
                  >
                    Restaurar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
