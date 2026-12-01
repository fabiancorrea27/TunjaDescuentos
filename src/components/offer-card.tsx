import Link from "next/link";

import { offerStatusLabel, offerStatusTone } from "@/lib/offers/status";
import type { OfferWithRestaurant } from "@/lib/offers/types";
import { daysLeft } from "@/lib/offers/validation";

export function OfferCard({
  offer,
  level = 2,
}: {
  offer: OfferWithRestaurant;
  level?: 2 | 3;
}) {
  const days = daysLeft(offer.validTo, new Date());
  const Heading = level === 3 ? "h3" : "h2";

  return (
    <article className="border-line bg-surface flex h-full flex-col rounded-xl border p-5">
      <p className="text-muted text-xs tracking-wide uppercase">
        {offer.restaurant.name}
        {offer.restaurant.zone === null ? "" : ` · ${offer.restaurant.zone}`}
      </p>
      <Heading className="mt-1 text-lg font-semibold">
        <Link
          className="-my-2 inline-flex min-h-11 items-center hover:underline hover:underline-offset-4"
          href={`/oferta/${offer.id}`}
        >
          {offer.title}
        </Link>
      </Heading>
      <p className="text-muted mt-2 text-sm">{offer.description}</p>
      <p className="text-muted mt-3 text-sm">{offer.conditions}</p>
      <div className="border-line mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-sm">
        <span className={`font-medium ${offerStatusTone(offer.status)}`}>
          {offerStatusLabel(offer, days)}
        </span>
        {offer.url === null ? null : (
          <a
            className="inline-flex min-h-11 items-center underline underline-offset-4"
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
