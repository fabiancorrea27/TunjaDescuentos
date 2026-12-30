import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { ErrorScreen } from "@/components/error-screen";
import { JsonLd } from "@/components/json-ld";
import { LinkPending } from "@/components/link-pending";
import { getCachedPublicCities } from "@/lib/locations/city";
import { readOrUnavailable } from "@/lib/offers/read";
import { offerReader } from "@/lib/offers/repository";
import { buildItemListJsonLd } from "@/lib/seo/structured-data";
import { cityPath, siteDescription, siteName } from "@/lib/site";

export const instant = false;

export const metadata: Metadata = {
  title: "Ofertas y descuentos de restaurantes en Colombia",
  description: siteDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName,
    url: "/",
    title: "Ofertas y descuentos de restaurantes en Colombia",
    description: siteDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: "Ofertas y descuentos de restaurantes en Colombia",
    description: siteDescription,
  },
};

export default async function CitiesPage() {
  await connection();

  const today = new Date();
  const data = await readOrUnavailable(async () => {
    const cities = await getCachedPublicCities();
    return Promise.all(
      cities.map(async (city) => {
        const [offers, restaurants] = await Promise.all([
          offerReader.getActiveOffers(city.id, today),
          offerReader.getRestaurants(city.id, today),
        ]);
        return {
          city,
          offers: offers.length,
          restaurants: restaurants.length,
        };
      }),
    );
  });

  if (data === null) {
    return <ErrorScreen />;
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <header className="border-line border-b pb-6">
        <p className="text-muted text-xs tracking-[0.16em] uppercase">
          {siteName}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Ofertas y descuentos de restaurantes en Colombia
        </h1>
        <p className="text-muted mt-2 max-w-2xl text-sm text-pretty">
          Elige tu ciudad para ver las promociones vigentes que los restaurantes
          publican en Instagram.
        </p>
      </header>

      {data.length > 0 ? (
        <JsonLd
          data={buildItemListJsonLd(
            data.map((entry) => ({
              name: `Ofertas de restaurantes en ${entry.city.name}`,
              path: cityPath(entry.city.id),
            })),
          )}
        />
      ) : null}

      <ul className="border-line mt-8 grid gap-x-12 gap-y-0 sm:grid-cols-2">
        {data.map((entry) => (
          <li className="border-line border-b py-5" key={entry.city.id}>
            <h2 className="text-xl font-normal tracking-tight">
              <Link
                className="hover:underline hover:underline-offset-4 inline-flex min-h-11 items-center"
                href={cityPath(entry.city.id)}
              >
                {entry.city.name}
                <LinkPending label={`Cargando ofertas de ${entry.city.name}`} />
              </Link>
            </h2>
            <p className="text-muted mt-1 text-sm">
              {entry.city.department} ·{" "}
              {entry.offers === 1
                ? "1 oferta vigente"
                : `${entry.offers} ofertas vigentes`}
              {" · "}
              {entry.restaurants === 1
                ? "1 restaurante"
                : `${entry.restaurants} restaurantes`}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
