import { prisma } from "@/lib/db";

import type {
  CityCatalog,
  CityRef,
  LocationCatalogOptions,
} from "./catalog";

export type AdminCity = {
  id: string;
  name: string;
  department: string;
  position: number;
  archived: boolean;
  zones: number;
  neighbourhoods: number;
  restaurants: number;
};

export type AdminZone = {
  id: string;
  cityId: string;
  slug: string;
  label: string;
  position: number;
  archived: boolean;
  neighbourhoods: number;
  restaurants: number;
};

export type AdminNeighbourhood = {
  id: string;
  cityId: string;
  zone: string;
  slug: string;
  label: string;
  position: number;
  archived: boolean;
  restaurants: number;
};

export type CityLocationData = {
  city: CityRef & { archived: boolean };
  zones: Array<{
    id: string;
    slug: string;
    label: string;
    position: number;
    archived: boolean;
  }>;
  neighbourhoods: Array<{
    id: string;
    zone: string;
    slug: string;
    label: string;
    position: number;
    archived: boolean;
  }>;
};

function cityRef(row: {
  id: string;
  name: string;
  department: string;
}): CityRef {
  return {
    id: row.id,
    name: row.name,
    department: row.department,
  };
}

export async function getPublicCities(): Promise<CityRef[]> {
  const rows = await prisma.city.findMany({
    where: { archivedAt: null },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { id: true, name: true, department: true },
  });
  return rows.map(cityRef);
}

export async function getAllCities(): Promise<CityRef[]> {
  const rows = await prisma.city.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    select: { id: true, name: true, department: true },
  });
  return rows.map(cityRef);
}

export async function getAdminCities(): Promise<AdminCity[]> {
  const rows = await prisma.city.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: {
      _count: {
        select: {
          zones: true,
          neighbourhoods: true,
          restaurants: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    department: row.department,
    position: row.position,
    archived: row.archivedAt !== null,
    zones: row._count.zones,
    neighbourhoods: row._count.neighbourhoods,
    restaurants: row._count.restaurants,
  }));
}

export async function getPublicCityBySlug(
  slug: string,
): Promise<CityRef | null> {
  const row = await prisma.city.findFirst({
    where: { id: slug, archivedAt: null },
    select: { id: true, name: true, department: true },
  });
  return row === null ? null : cityRef(row);
}

export async function getCityBySlug(slug: string): Promise<CityRef | null> {
  const row = await prisma.city.findUnique({
    where: { id: slug },
    select: { id: true, name: true, department: true },
  });
  return row === null ? null : cityRef(row);
}

export async function getCityLocationData(
  cityId: string,
): Promise<CityLocationData | null> {
  const city = await prisma.city.findUnique({
    where: { id: cityId },
    select: {
      id: true,
      name: true,
      department: true,
      archivedAt: true,
    },
  });

  if (city === null) {
    return null;
  }

  const [zones, neighbourhoods] = await Promise.all([
    prisma.zone.findMany({
      where: { cityId },
      orderBy: [{ position: "asc" }, { label: "asc" }],
      select: {
        id: true,
        slug: true,
        label: true,
        position: true,
        archivedAt: true,
      },
    }),
    prisma.neighbourhood.findMany({
      where: { cityId },
      orderBy: [{ position: "asc" }, { label: "asc" }],
      select: {
        id: true,
        zone: true,
        slug: true,
        label: true,
        position: true,
        archivedAt: true,
      },
    }),
  ]);

  return {
    city: { ...cityRef(city), archived: city.archivedAt !== null },
    zones: zones.map((zone) => ({
      id: zone.id,
      slug: zone.slug,
      label: zone.label,
      position: zone.position,
      archived: zone.archivedAt !== null,
    })),
    neighbourhoods: neighbourhoods.map((neighbourhood) => ({
      id: neighbourhood.id,
      zone: neighbourhood.zone,
      slug: neighbourhood.slug,
      label: neighbourhood.label,
      position: neighbourhood.position,
      archived: neighbourhood.archivedAt !== null,
    })),
  };
}

export async function getPublicCityCatalog(
  cityId: string,
): Promise<CityCatalog | null> {
  const data = await getCityLocationData(cityId);
  if (data === null || data.city.archived) {
    return null;
  }

  const activeZones = data.zones.filter((zone) => !zone.archived);
  const activeZoneSlugs = new Set(activeZones.map((zone) => zone.slug));

  return {
    city: cityRef(data.city),
    zones: activeZones.map((zone) => ({
      value: zone.slug,
      label: zone.label,
    })),
    neighbourhoods: data.neighbourhoods
      .filter(
        (neighbourhood) =>
          !neighbourhood.archived && activeZoneSlugs.has(neighbourhood.zone),
      )
      .map((neighbourhood) => ({
        value: neighbourhood.slug,
        label: neighbourhood.label,
        zone: neighbourhood.zone,
      })),
  };
}

export async function getLocationCatalogOptions(): Promise<LocationCatalogOptions> {
  const data = await prisma.city.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: {
      zones: {
        orderBy: [{ position: "asc" }, { label: "asc" }],
        select: { slug: true, label: true, archivedAt: true },
      },
      neighbourhoods: {
        orderBy: [{ position: "asc" }, { label: "asc" }],
        select: { slug: true, label: true, zone: true, archivedAt: true },
      },
    },
  });

  return {
    cities: data.map((city) => ({
      id: city.id,
      name: city.name,
      department: city.department,
      archived: city.archivedAt !== null,
      zones: city.zones.map((zone) => ({
        value: zone.slug,
        label: zone.label,
        archived: zone.archivedAt !== null,
      })),
      neighbourhoods: city.neighbourhoods.map((neighbourhood) => ({
        value: neighbourhood.slug,
        label: neighbourhood.label,
        zone: neighbourhood.zone,
        archived: neighbourhood.archivedAt !== null,
      })),
    })),
  };
}

export async function getZoneLabels(
  cityId: string,
): Promise<Map<string, string>> {
  const rows = await prisma.zone.findMany({
    where: { cityId },
    select: { slug: true, label: true },
  });
  return new Map(rows.map((row) => [row.slug, row.label]));
}

export async function getNeighbourhoodLabels(
  cityId: string,
): Promise<Map<string, string>> {
  const rows = await prisma.neighbourhood.findMany({
    where: { cityId },
    select: { slug: true, label: true },
  });
  return new Map(rows.map((row) => [row.slug, row.label]));
}

export async function getAdminZones(cityId: string): Promise<AdminZone[]> {
  const rows = await prisma.zone.findMany({
    where: { cityId },
    orderBy: [{ position: "asc" }, { label: "asc" }],
  });

  const counts = await Promise.all(
    rows.map(async (zone) => ({
      id: zone.id,
      count: await prisma.restaurant.count({
        where: { cityId, zone: zone.slug },
      }),
      neighbourhoods: await prisma.neighbourhood.count({
        where: { cityId, zone: zone.slug },
      }),
    })),
  );
  const countsById = new Map(counts.map((row) => [row.id, row]));

  return rows.map((zone) => ({
    id: zone.id,
    cityId: zone.cityId,
    slug: zone.slug,
    label: zone.label,
    position: zone.position,
    archived: zone.archivedAt !== null,
    neighbourhoods: countsById.get(zone.id)?.neighbourhoods ?? 0,
    restaurants: countsById.get(zone.id)?.count ?? 0,
  }));
}

export async function getAdminNeighbourhoods(
  cityId: string,
): Promise<AdminNeighbourhood[]> {
  const rows = await prisma.neighbourhood.findMany({
    where: { cityId },
    orderBy: [{ position: "asc" }, { label: "asc" }],
  });

  const counts = await Promise.all(
    rows.map(async (neighbourhood) => ({
      id: neighbourhood.id,
      count: await prisma.restaurant.count({
        where: { cityId, neighbourhood: neighbourhood.slug },
      }),
    })),
  );
  const countsById = new Map(counts.map((row) => [row.id, row.count]));

  return rows.map((neighbourhood) => ({
    id: neighbourhood.id,
    cityId: neighbourhood.cityId,
    zone: neighbourhood.zone,
    slug: neighbourhood.slug,
    label: neighbourhood.label,
    position: neighbourhood.position,
    archived: neighbourhood.archivedAt !== null,
    restaurants: countsById.get(neighbourhood.id) ?? 0,
  }));
}
