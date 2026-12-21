import { renderOgImage } from "@/lib/seo/og-image";

export const alt =
  "Ofertas Tunja: ofertas y descuentos de restaurantes en Tunja";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({
    kicker: "Ofertas de restaurantes",
    title: "Ofertas de restaurantes en Tunja",
    detail:
      "Descuentos y promociones vigentes, actualizadas desde Instagram.",
  });
}
