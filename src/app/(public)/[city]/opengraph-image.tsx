import { connection } from "next/server";

import { getPublicCityBySlug } from "@/lib/locations/repository";
import { renderOgImage } from "@/lib/seo/og-image";

export const alt = "MordisCO: ofertas y descuentos de restaurantes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  await connection();
  const { city: citySlug } = await params;
  const city = await getPublicCityBySlug(citySlug);

  if (city === null) {
    return renderOgImage({
      kicker: "Ofertas de restaurantes",
      title: "MordisCO",
      detail:
        "Descuentos y promociones vigentes de restaurantes en Colombia.",
    });
  }

  return renderOgImage({
    kicker: "Ofertas de restaurantes",
    title: `Ofertas de restaurantes en ${city.name}`,
    detail:
      "Descuentos y promociones vigentes, actualizadas desde Instagram.",
  });
}
