import { connection } from "next/server";

import { formatDay } from "@/lib/dates";
import { getPublicCityBySlug } from "@/lib/locations/repository";
import { offerHighlight } from "@/lib/offers/highlight";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { renderOgImage } from "@/lib/seo/og-image";

export const alt = "Oferta de restaurante en MordisCO";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fallback = {
  kicker: "Ofertas de restaurantes",
  title: "MordisCO",
  detail: "Descuentos y promociones vigentes de restaurantes en Colombia.",
};

export default async function Image({
  params,
}: {
  params: Promise<{ city: string; id: string }>;
}) {
  await connection();

  const { city: citySlug, id } = await params;
  const city = await getPublicCityBySlug(citySlug);
  if (city === null) {
    return renderOgImage(fallback);
  }

  const offer = await readOrUnavailable(() =>
    offerReader.getOfferById(city.id, id, new Date()),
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
    detail: `${offer.restaurant.name} · ${value} · ${city.name} · hasta el ${formatDay(offer.validTo)}`,
  });
}
