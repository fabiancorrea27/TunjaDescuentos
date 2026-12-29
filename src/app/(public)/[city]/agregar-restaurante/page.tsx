import type { Metadata } from "next";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { requireCity } from "@/lib/locations/city";
import { getPublicCityCatalog } from "@/lib/locations/repository";
import { cityPath } from "@/lib/site";

import { submitRestaurant } from "./actions";
import { RestaurantSubmitForm } from "./submit-form";

export const instant = false;

type CityProps = { params: Promise<{ city: string }> };

export async function generateMetadata({
  params,
}: CityProps): Promise<Metadata> {
  await connection();
  const { city: slug } = await params;
  const city = await requireCity(slug);

  return {
    title: `Agrega tu restaurante en ${city.name}`,
    description: `Propón un restaurante que falta en MordisCO en ${city.name}. Revisamos cada propuesta antes de publicarla.`,
    alternates: {
      canonical: cityPath(city.id, "/agregar-restaurante"),
    },
  };
}

export default async function AddRestaurantPage({ params }: CityProps) {
  await connection();
  const { city: slug } = await params;
  const city = await requireCity(slug);
  const catalog = await getPublicCityCatalog(city.id);

  if (catalog === null) {
    return <ErrorScreen />;
  }

  const action = submitRestaurant.bind(null, city.id);

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        Agrega tu restaurante
      </h1>
      <p className="text-muted mt-2 text-sm">
        Si tu restaurante todavía no está en el directorio de {city.name}, deja
        sus datos. Lo revisamos antes de publicarlo, así que puede tardar un día
        en aparecer.
      </p>

      <RestaurantSubmitForm action={action} catalog={catalog} city={city} />
    </main>
  );
}
