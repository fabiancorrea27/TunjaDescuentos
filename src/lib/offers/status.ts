import { formatDay, formatDue } from "@/lib/dates";
import type { OfferStatus, OfferWithRestaurant } from "@/lib/offers/types";

const tone: Record<OfferStatus, string> = {
  scheduled: "text-muted",
  active: "text-ink",
  expiring: "text-urgent",
  expired: "text-muted",
};

export function offerStatusTone(status: OfferStatus): string {
  return tone[status];
}

export function offerStatusLabel(
  offer: OfferWithRestaurant,
  days: number,
): string {
  switch (offer.status) {
    case "scheduled":
      return `Por empezar el ${formatDay(offer.validFrom)}`;
    case "expired":
      return `Venció el ${formatDay(offer.validTo)}`;
    case "expiring":
      return formatDue(days);
    case "active":
      return `Vigente hasta el ${formatDay(offer.validTo)}`;
  }
}
