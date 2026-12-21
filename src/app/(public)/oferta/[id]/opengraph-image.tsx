import { connection } from "next/server";

import { formatDay } from "@/lib/dates";
import { offerHighlight } from "@/lib/offers/highlight";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { renderOgImage } from "@/lib/seo/og-image";

export const alt = "Oferta de restaurante en Ofertas Tunja";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fallback = {
  kicker: "Ofertas de restaurantes",
  title: "Ofertas Tunja",
  detail: "Descuentos y promociones vigentes de restaurantes en Tunja.",
};

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const { id } = await params;
  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(id, new Date()),
  );

  if (offer === undefined || offer === null) {
    return renderOgImage(fallback);
  }

  const highlight = offerHighlight(offer.type, offer.value);
  const value =
    highlight.detail === null
      ? highlight.headline
      : `${highlight.headline}: ${highlight.detail}`;

  return renderOgImage({
    kicker: "Oferta vigente",
    title: offer.title,
    detail: `${offer.restaurant.name} · ${value} · hasta el ${formatDay(offer.validTo)}`,
  });
}
