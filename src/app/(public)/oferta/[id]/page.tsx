import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { formatDay } from "@/lib/dates";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import { daysLeft } from "@/lib/offers/validation";
import { buildOfferJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/oferta/[id]">): Promise<Metadata> {
  const { id } = await params;
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(id, new Date()),
  );

  if (offer === null) {
    return {};
  }

  if (offer === undefined) {
    return { title: "Oferta no encontrada" };
  }

  return {
    title: `${offer.title} · ${offer.restaurant.name}`,
    description: offer.description,
    alternates: { canonical: `/oferta/${offer.id}` },
    openGraph: {
      type: "article",
      title: offer.title,
      description: offer.description,
    },
  };
}

export default async function OfferPage({ params }: PageProps<"/oferta/[id]">) {
  await connection();

  const { id } = await params;
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(id, new Date()),
  );

  if (offer === null) {
    return <ErrorScreen />;
  }

  if (offer === undefined) {
    notFound();
  }

  const days = daysLeft(offer.validTo, new Date());

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <Link
        className="text-muted inline-flex min-h-11 items-center text-sm hover:text-ink"
        href="/"
      >
        Volver a las ofertas de hoy
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,42rem)_minmax(0,20rem)] lg:items-start lg:justify-between lg:gap-12">
        <article>
          <p className="text-muted text-xs tracking-[0.12em] uppercase">
            {offer.restaurant.name}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {offer.title}
          </h1>
          <p className="mt-3">{offer.description}</p>

          <p
            className={`mt-4 text-sm font-medium ${offerStatusTone(offer.status)}`}
          >
            {offerStatusLabel(offer, days)}
          </p>
        </article>

        <aside
          aria-label="Datos de la oferta"
          className="border-line bg-surface rounded-xl border p-5 text-sm lg:sticky lg:top-6"
        >
          {offer.url === null ? null : (
            <a
              className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-[background-color]"
              href={offer.url}
              rel="noopener noreferrer"
              target="_blank"
            >
              Ver la publicación original en Instagram
            </a>
          )}

          <dl className="border-line mt-5 flex flex-col gap-5 border-t pt-5">
            <div>
              <dt className="text-muted text-xs tracking-[0.12em] uppercase">
                Condiciones
              </dt>
              <dd className="mt-1">{offer.conditions}</dd>
            </div>
            <div>
              <dt className="text-muted text-xs tracking-[0.12em] uppercase">
                Vigencia
              </dt>
              <dd className="mt-1">
                Del {formatDay(offer.validFrom)} al {formatDay(offer.validTo)}
              </dd>
            </div>
            <div>
              <dt className="text-muted text-xs tracking-[0.12em] uppercase">
                Restaurante
              </dt>
              <dd className="mt-1">
                {offer.restaurant.name} · {offer.restaurant.category}
                {offer.restaurant.zone === null
                  ? ""
                  : ` · ${offer.restaurant.zone}`}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <JsonLd data={buildOfferJsonLd(offer)} />
    </main>
  );
}
