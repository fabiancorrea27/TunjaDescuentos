import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { OfferCard } from "@/components/offer-card";
import { Pagination } from "@/components/pagination";
import { requireCity } from "@/lib/locations/city";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import {
  OFFERS_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import { buildRestaurantJsonLd } from "@/lib/seo/structured-data";
import { cityPath } from "@/lib/site";

export const instant = false;

type DetailProps = {
  params: Promise<{ city: string; slug: string }>;
};

export async function generateMetadata({
  params,
}: DetailProps): Promise<Metadata> {
  await connection();

  const { city: citySlug, slug } = await params;
  const city = await requireCity(citySlug);
  const restaurant = await readOrUnavailable(() =>
    offerReader.getRestaurantBySlug(city.id, slug, new Date()),
  );

  if (restaurant === null) {
    return {};
  }

  if (restaurant === undefined) {
    return { title: "Restaurante no encontrado" };
  }

  const spot =
    restaurant.neighbourhoodLabel ?? restaurant.zoneLabel ?? restaurant.zone;
  const place = spot === null ? city.name : `${spot}, ${city.name}`;

  return {
    title: `${restaurant.name}: ofertas vigentes`,
    description: `Ofertas vigentes de ${restaurant.name}, ${restaurant.category} en ${place}.`,
    alternates: {
      canonical: cityPath(city.id, `/restaurantes/${restaurant.id}`),
    },
  };
}

export default async function RestaurantPage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();

  const { city: citySlug, slug } = await params;
  const city = await requireCity(citySlug);
  const query = await searchParams;
  const today = new Date();
  const restaurant = await readOrUnavailable(() =>
    offerReader.getRestaurantBySlug(city.id, slug, today),
  );

  if (restaurant === null) {
    return <ErrorScreen />;
  }

  if (restaurant === undefined) {
    notFound();
  }

  const offers = await readOrUnavailable(() =>
    offerReader.getOffersByRestaurant(city.id, restaurant.id, today),
  );
  if (offers === null) {
    return <ErrorScreen />;
  }

  const offersPage = paginate(offers, parsePage(query.pagina), OFFERS_PER_PAGE);
  const basePath = cityPath(city.id, `/restaurantes/${restaurant.id}`);
  const spot =
    restaurant.neighbourhoodLabel ?? restaurant.zoneLabel ?? restaurant.zone;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <Link
        className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm"
        href={cityPath(city.id, "/restaurantes")}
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
        Volver a restaurantes
      </Link>

      <header className="border-line mt-6 border-b pb-6">
        <p className="text-muted text-xs tracking-[0.12em] uppercase">
          {restaurant.category}
          {spot === null ? "" : ` · ${spot}`}
        </p>
        <h1
          className="scroll-mt-4 mt-1 text-3xl font-semibold tracking-tight"
          id="ofertas-restaurante"
        >
          {restaurant.name}
        </h1>
        <p className="text-muted mt-2 text-sm">
          {offers.length === 0
            ? "Sin publicaciones recientes"
            : `${offers.length} ${
                offers.length === 1 ? "oferta vigente" : "ofertas vigentes"
              }`}
        </p>
        {restaurant.account === null ? null : (
          <a
            className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4"
            href={`https://www.instagram.com/${restaurant.account}/`}
            rel="noopener noreferrer"
            target="_blank"
          >
            @{restaurant.account}
          </a>
        )}
      </header>

      <JsonLd data={buildRestaurantJsonLd(restaurant)} />

      <section
        aria-label={`Ofertas de ${restaurant.name}`}
        className="border-line mt-6 grid gap-x-12 gap-y-0 sm:grid-cols-2"
      >
        {offers.length === 0 ? (
          <p className="text-muted text-sm sm:col-span-full">
            Este restaurante no tiene ofertas vigentes ahora. Sus publicaciones
            se revisan todos los días.
          </p>
        ) : (
          offersPage.items.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))
        )}
      </section>

      <Pagination
        buildHref={(page) => pageHref(basePath, {}, "pagina", page)}
        label={`Paginación de ofertas de ${restaurant.name}`}
        page={offersPage.page}
        scrollTargetId="ofertas-restaurante"
        totalPages={offersPage.totalPages}
      />
    </main>
  );
}
