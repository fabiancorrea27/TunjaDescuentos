import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { formatDay } from "@/lib/dates";
import { offerHighlight } from "@/lib/offers/highlight";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import { daysLeft } from "@/lib/offers/validation";
import { neighbourhoodLabel } from "@/lib/restaurants/options";
import { buildOfferJsonLd } from "@/lib/seo/structured-data";

export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<"/oferta/[id]">): Promise<Metadata> {
  // The status depends on today, which is unstable while prerendering: without
  // this, `new Date()` throws "unstable value" on every load of the detail.
  await connection();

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

  const description = `${offer.title} en ${offer.restaurant.name}, Tunja. ${offer.description}`;

  return {
    title: `${offer.title} · ${offer.restaurant.name}`,
    description,
    alternates: { canonical: `/oferta/${offer.id}` },
    openGraph: {
      type: "article",
      url: `/oferta/${offer.id}`,
      title: offer.title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: offer.title,
      description,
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
  const highlight = offerHighlight(offer.type, offer.value);
  // The neighbourhood is what a visitor recognises; zone is the filter bucket and
  // only stands in for rows saved before the list existed.
  const spot =
    neighbourhoodLabel(offer.restaurant.neighbourhood) ??
    offer.restaurant.zone;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <Link
        className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm"
        href="/"
      >
        Volver a las ofertas de hoy
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-16">
        <article>
          <Link
            className="text-muted hover:text-ink text-xs tracking-[0.12em] uppercase underline-offset-4 hover:underline"
            href={`/restaurantes/${offer.restaurant.id}`}
          >
            {offer.restaurant.name}
            {spot === null ? "" : ` · ${spot}`}
          </Link>

          <p className="text-accent mt-3 text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
            {highlight.headline}
            {highlight.detail === null ? null : (
              <span className="text-muted mt-1 block text-sm font-semibold tracking-[0.08em] uppercase">
                {highlight.detail}
              </span>
            )}
          </p>

          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-balance">
            {offer.title}
          </h1>
          <p className="mt-3 max-w-[65ch] text-pretty">{offer.description}</p>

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
                <Link
                  className="hover:text-ink underline underline-offset-4"
                  href={`/restaurantes/${offer.restaurant.id}`}
                >
                  {offer.restaurant.name}
                </Link>
                {" · "}
                {offer.restaurant.category}
                {spot === null ? "" : ` · ${spot}`}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <JsonLd data={buildOfferJsonLd(offer)} />
    </main>
  );
}
