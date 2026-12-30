import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { formatDay } from "@/lib/dates";
import { requireCity } from "@/lib/locations/city";
import { offerHighlight } from "@/lib/offers/highlight";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import { daysLeft } from "@/lib/offers/validation";
import { buildOfferJsonLd } from "@/lib/seo/structured-data";
import { cityPath } from "@/lib/site";

export const instant = false;

type OfferPageProps = {
  params: Promise<{ city: string; id: string }>;
};

export async function generateMetadata({
  params,
}: OfferPageProps): Promise<Metadata> {
  await connection();

  const { city: citySlug, id } = await params;
  const city = await requireCity(citySlug);
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(city.id, id, new Date()),
  );

  if (offer === null) {
    return {};
  }

  if (offer === undefined) {
    return { title: "Oferta no encontrada" };
  }

  const description = `${offer.title} en ${offer.restaurant.name}, ${offer.restaurant.cityName}. ${offer.description}`;
  const path = cityPath(city.id, `/oferta/${offer.id}`);

  return {
    title: `${offer.title} · ${offer.restaurant.name}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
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

export default async function OfferPage({ params }: OfferPageProps) {
  await connection();

  const { city: citySlug, id } = await params;
  const city = await requireCity(citySlug);
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(city.id, id, new Date()),
  );

  if (offer === null) {
    return <ErrorScreen />;
  }

  if (offer === undefined) {
    notFound();
  }

  const days = daysLeft(offer.validTo, new Date());
  const highlight = offerHighlight(offer.type, offer.value);
  const spot =
    offer.restaurant.neighbourhoodLabel ??
    offer.restaurant.zoneLabel ??
    offer.restaurant.zone;
  const restaurantPath = cityPath(
    city.id,
    `/restaurantes/${offer.restaurant.id}`,
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <Link
        className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm"
        href={cityPath(city.id)}
      >
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 translate-y-0.5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.75"
          viewBox="0 0 24 24"
        >
          <path d="m15 18-6-6 6-6" />
        </svg>
        Volver a las ofertas de hoy
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-16">
        <article>
          <Link
            className="text-muted hover:text-ink text-xs tracking-[0.12em] uppercase underline-offset-4 hover:underline"
            href={restaurantPath}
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
                  href={restaurantPath}
                >
                  {offer.restaurant.name}
                </Link>
                {" · "}
                {offer.restaurant.category}
                {spot === null ? "" : ` · ${spot}`}
                {offer.restaurant.cityName ? ` · ${offer.restaurant.cityName}` : ""}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <JsonLd data={buildOfferJsonLd(offer)} />
    </main>
  );
}
