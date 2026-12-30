"use client";

import { useRouter } from "next/navigation";

import type { AdminCity } from "@/lib/locations/repository";

type LocationCitySelectProps = {
  cities: readonly Pick<AdminCity, "id" | "name" | "archived">[];
  selectedCityId: string;
  section: "zonas" | "barrios";
};

export function LocationCitySelect({
  cities,
  selectedCityId,
  section,
}: LocationCitySelectProps) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col gap-1.5 sm:w-auto">
      <label
        className="text-muted text-xs tracking-[0.12em] uppercase"
        htmlFor="ubicaciones-ciudad"
      >
        Ciudad
      </label>
      <select
        className="border-line bg-surface text-ink h-11 w-full min-w-48 rounded-lg border px-3 text-sm sm:w-auto"
        id="ubicaciones-ciudad"
        onChange={(event) => {
          router.push(
            `/admin/ubicaciones?seccion=${section}&ciudad=${encodeURIComponent(event.target.value)}`,
          );
        }}
        value={selectedCityId}
      >
        {cities.map((city) => (
          <option key={city.id} value={city.id}>
            {city.name}
            {city.archived ? " (archivada)" : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
