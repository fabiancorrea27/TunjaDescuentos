import type { ReactNode } from "react";

import { PublicShell } from "@/components/public-shell";
import { getCachedPublicCities } from "@/lib/locations/city";

export const instant = false;

export default async function GlobalPublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cities = await getCachedPublicCities();

  return (
    <PublicShell cities={cities} city={null}>
      {children}
    </PublicShell>
  );
}
