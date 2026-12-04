import Link from "next/link";

import { offerHighlight } from "@/lib/offers/highlight";
import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { daysLeft } from "@/lib/offers/validation";

// A ruled entry, not a box. The value sits in a fixed left column and shares a
// baseline row with the title, so the eye can scan one edge of the list and
// read only the discounts. The title's link is the card's single destination
// and stretches over the whole entry with a pseudo-element; "Ver publicación"
// is lifted above that overlay so it stays operable, which is the pattern the
// card guide requires when a card both navigates and carries a second link.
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

  return (
    <article className="group border-line relative grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 border-b pb-5 pt-4 has-[a.card-link:focus-visible]:outline has-[a.card-link:focus-visible]:outline-2 has-[a.card-link:focus-visible]:outline-offset-4">
      <p className="text-muted col-start-2 row-start-1 m-0 mb-0.5 text-[0.625rem] tracking-[0.08em] uppercase">
        {offer.restaurant.name}
        {offer.restaurant.zone === null ? "" : ` · ${offer.restaurant.zone}`}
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
          <small className="text-muted mt-0.5 block text-[0.5625rem] font-semibold leading-tight tracking-[0.05em] uppercase">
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
        </Link>
      </Heading>

      <p className="text-muted col-start-2 row-start-3 m-0 line-clamp-2 text-sm leading-normal text-pretty">
        {offer.description}
      </p>

      <div className="col-start-2 row-start-4 mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.6875rem]">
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
