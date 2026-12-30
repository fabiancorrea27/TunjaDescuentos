import type { Metadata } from "next";
import { connection } from "next/server";

import { requireCity } from "@/lib/locations/city";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { cityPath } from "@/lib/site";

import { submitOffer } from "./actions";
import { SubmitForm } from "./submit-form";

export const instant = false;

type CityProps = { params: Promise<{ city: string }> };

export async function generateMetadata({
  params,
}: CityProps): Promise<Metadata> {
  await connection();
  const { city: slug } = await params;
  const city = await requireCity(slug);

  return {
    title: `Envía tu oferta en ${city.name}`,
    description: `Publica gratis la promoción de tu restaurante en ${city.name}. Revisamos cada oferta antes de publicarla.`,
    alternates: { canonical: cityPath(city.id, "/enviar") },
  };
}

export default async function SubmitPage({ params }: CityProps) {
  await connection();
  const { city: slug } = await params;
  const city = await requireCity(slug);
  const restaurants = await readOrUnavailable(() =>
    offerReader.getRestaurants(city.id, new Date()),
  );
  const action = submitOffer.bind(null, city.id);

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Envía tu oferta</h1>
      <p className="text-muted mt-2 text-sm">
        Es gratis. Revisamos cada promoción antes de publicarla, así que puede
        tardar un día en aparecer en {city.name}.
      </p>

      {restaurants === null ? (
        <p
          className="border-line mt-8 border-t pt-5 text-sm text-muted"
          role="status"
        >
          No pudimos cargar la lista de restaurantes ahora mismo. Inténtalo de
          nuevo en un rato.
        </p>
      ) : (
        <SubmitForm action={action} cityId={city.id} restaurants={restaurants} />
      )}
    </main>
  );
}
