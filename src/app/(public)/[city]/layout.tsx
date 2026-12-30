import type { ReactNode } from "react";

import { PublicShell } from "@/components/public-shell";
import { requireCity, getCachedPublicCities } from "@/lib/locations/city";

export const instant = false;

export default async function CityLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ city: string }>;
}) {
  const { city: slug } = await params;
  const city = await requireCity(slug);
  const cities = await getCachedPublicCities();

  return (
    <PublicShell cities={cities} city={city}>
      {children}
    </PublicShell>
  );
}
