import Link from "next/link";

import { LinkPending } from "@/components/link-pending";
import { offerHighlight } from "@/lib/offers/highlight";
import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { daysLeft } from "@/lib/offers/validation";
import { neighbourhoodLabel } from "@/lib/restaurants/options";

// A ruled entry, not a box: the value sits in a fixed left column on the title's
// baseline so the eye scans one edge. The title's link stretches over the entry;
// "Ver publicación" sits above it to stay operable.
export function OfferCard({
  offer,
  level = 2,
}: {
  offer: OfferWithRestaurant;
  level?: 2 | 3;
}) {
  const days = daysLeft(offer.validTo, new Date());
  const Heading = level === 3 ? "h3" : "h2";
  const highlight = offerHighlight(offer.type, offer.value);
  // A word headline ("Combo", "Gratis") cannot carry the figure size in a
  // 5.5rem column; a number can.
  const isWord = !/\d/.test(highlight.headline);
  // The neighbourhood is the specific place ("Maldonado"); zone is only the
  // filter bucket, so it is the fallback for rows saved before the list existed.
  const spot =
    neighbourhoodLabel(offer.restaurant.neighbourhood) ??
    offer.restaurant.zone;

  return (
    <article className="group border-line relative grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 border-b pb-5 pt-4 has-[a.card-link:focus-visible]:outline has-[a.card-link:focus-visible]:outline-2 has-[a.card-link:focus-visible]:outline-offset-4">
      <p className="text-muted col-start-2 row-start-1 m-0 mb-0.5 text-[0.6875rem] font-medium tracking-[0.08em] uppercase">
        {offer.restaurant.name}
        {spot === null ? "" : ` · ${spot}`}
      </p>

      <div
        aria-hidden="true"
        className="text-accent col-start-1 row-start-2 self-baseline text-right font-bold tracking-tight tabular-nums"
      >
        <span
          className={
            isWord
              ? "text-base leading-normal"
              : "text-[1.75rem] leading-[1.3125]"
          }
        >
          {highlight.headline}
        </span>
        {highlight.detail === null ? null : (
          <small className="text-muted mt-0.5 block text-[0.6875rem] font-semibold leading-tight tracking-[0.04em] uppercase">
            {highlight.detail}
          </small>
        )}
      </div>

      {/* A ring on the whole entry, drawn by the card rather than the link, so
          the focus target matches the click target. */}
      <Heading className="col-start-2 row-start-2 m-0 mb-1 text-[1.125rem] font-normal leading-[1.3] text-balance">
        <Link
          className="card-link text-ink before:absolute before:inset-0 before:content-[''] hover:underline hover:underline-offset-[3px] focus-visible:outline-none"
          href={`/oferta/${offer.id}`}
        >
          {offer.title}
          <LinkPending label="Cargando oferta" />
        </Link>
      </Heading>

      <p className="text-muted col-start-2 row-start-3 m-0 line-clamp-2 text-sm leading-normal text-pretty">
        {offer.description}
      </p>

      <div className="col-start-2 row-start-4 mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
        <span className={`font-medium ${offerStatusTone(offer.status)}`}>
          {offerStatusLabel(offer, days)}
        </span>
        {offer.url === null ? null : (
          <a
            className="text-muted hover:text-ink relative z-10 inline-flex min-h-11 items-center underline underline-offset-4"
            href={offer.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            Ver publicación
          </a>
        )}
      </div>
    </article>
  );
}
