import Link from "next/link";

import { formatDay } from "@/lib/dates";
import type { OfferWithRestaurant } from "@/lib/offers/types";

const statusLabel = {
  scheduled: "Por empezar",
  active: "Vigente",
  expiring: "Por vencer",
  expired: "Vencida",
} as const;

export function OfferCard({ offer }: { offer: OfferWithRestaurant }) {
  const isUpcoming = offer.status === "scheduled";

  return (
    <article className="border-line rounded-xl border bg-white p-5">
      <p className="text-muted text-xs tracking-wide uppercase">
        {offer.restaurant.name}
      </p>
      <h2 className="mt-1 text-lg font-semibold">
        <Link
          className="hover:underline hover:underline-offset-4"
          href={`/oferta/${offer.id}`}
        >
          {offer.title}
        </Link>
      </h2>
      <p className="text-muted mt-2 text-sm">{offer.description}</p>
      <p className="text-muted mt-3 text-sm">{offer.conditions}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span
          className={
            isUpcoming ? "text-muted font-medium" : "text-accent font-medium"
          }
        >
          {isUpcoming
            ? `${statusLabel.scheduled} el ${formatDay(offer.validFrom)}`
            : `${statusLabel[offer.status]} hasta el ${formatDay(offer.validTo)}`}
        </span>
        <a
          className="underline underline-offset-4"
          href={offer.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver publicación
        </a>
      </div>
    </article>
  );
}
