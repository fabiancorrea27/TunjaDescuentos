import { connection } from "next/server";

import { OfferCard } from "@/components/offer-card";
import { formatLongDate } from "@/lib/dates";
import { getActiveOffers } from "@/lib/offers/repository";

export const instant = false;

export default async function Home() {
  await connection();

  const today = new Date();
  const offers = getActiveOffers(today);
  const summary =
    offers.length === 0
      ? "Hoy no hay ofertas vigentes en Tunja"
      : `${offers.length} ${offers.length === 1 ? "oferta vigente" : "ofertas vigentes"} hoy en Tunja`;

  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-sm capitalize">{formatLongDate(today)}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Ofertas Tunja</h1>
        <p className="text-muted mt-2 text-sm">{summary}</p>
      </header>

      <section aria-label="Ofertas vigentes" className="mt-6 flex flex-col gap-4">
        {offers.length === 0 ? (
          <p className="text-muted text-sm">
            Vuelve mañana: las cuentas de Instagram se revisan todos los días.
          </p>
        ) : (
          offers.map((offer) => <OfferCard key={offer.id} offer={offer} />)
        )}
      </section>
    </main>
  );
}
