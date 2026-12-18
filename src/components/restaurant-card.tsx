import Link from "next/link";

import { LinkPending } from "@/components/link-pending";
import type { RestaurantSummary } from "@/lib/offers/types";
import { neighbourhoodLabel } from "@/lib/restaurants/options";

export function RestaurantCard({
  restaurant,
}: {
  restaurant: RestaurantSummary;
}) {
  // Neighbourhood first: it is the place a visitor recognises. Zone is the filter
  // bucket and only stands in for rows saved before the list existed.
  const spot =
    neighbourhoodLabel(restaurant.neighbourhood) ?? restaurant.zone;
  const offersText =
    restaurant.activeOffers === 0
      ? "Sin ofertas vigentes"
      : `${restaurant.activeOffers} ${
          restaurant.activeOffers === 1 ? "oferta vigente" : "ofertas vigentes"
        }`;

  return (
    <article className="border-line bg-surface flex h-full flex-col rounded-xl border p-5">
      <p className="text-muted text-xs tracking-wide uppercase">
        {restaurant.category}
        {spot === null ? "" : ` · ${spot}`}
      </p>
      <h2 className="mt-1 text-lg font-semibold">
        <Link
          className="hover:underline hover:underline-offset-4 -my-2 inline-flex min-h-11 items-center"
          href={`/restaurantes/${restaurant.id}`}
        >
          {restaurant.name}
          <LinkPending label="Cargando restaurante" />
        </Link>
      </h2>
      <p className="mt-2 text-sm tabular-nums">{offersText}</p>
      {restaurant.account === null ? null : (
        <a
          className="text-muted mt-auto inline-flex min-h-11 items-center text-sm underline underline-offset-4"
          href={`https://www.instagram.com/${restaurant.account}/`}
          rel="noopener noreferrer"
          target="_blank"
        >
          @{restaurant.account}
        </a>
      )}
    </article>
  );
}
