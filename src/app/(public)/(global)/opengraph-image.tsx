import { renderOgImage } from "@/lib/seo/og-image";

export const alt =
  "MordisCO: ofertas y descuentos de restaurantes en Colombia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    kicker: "Ofertas de restaurantes",
    title: "Ofertas y descuentos de restaurantes en Colombia",
    detail:
      "Descuentos y promociones vigentes, actualizadas desde Instagram.",
  });
}
