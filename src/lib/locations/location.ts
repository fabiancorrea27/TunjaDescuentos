import type { CityLocationData } from "./repository";

export type RestaurantLocationInput = {
  cityId: string;
  zone: string | null;
  neighbourhood: string | null;
};

export type ExistingRestaurantLocation = {
  cityId: string;
  zone: string | null;
  neighbourhood: string | null;
};

export type LocationValidation =
  | { ok: true; zone: string | null; neighbourhood: string | null }
  | { ok: false; errors: Partial<Record<"cityId" | "zone" | "neighbourhood", string>> };

function normalized(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim().toLowerCase();
  return trimmed === "" ? null : trimmed;
}

export function validateRestaurantLocation(
  input: RestaurantLocationInput,
  city: CityLocationData | null,
  existing?: ExistingRestaurantLocation,
): LocationValidation {
  if (city === null) {
    return {
      ok: false,
      errors: { cityId: "Elige una ciudad de la lista." },
    };
  }

  const cityId = normalized(input.cityId) ?? city.city.id;
  if (cityId !== city.city.id) {
    return {
      ok: false,
      errors: { cityId: "Elige una ciudad de la lista." },
    };
  }

  const zone = normalized(input.zone);
  const neighbourhood = normalized(input.neighbourhood);

  // Chained cities may have been archived after a restaurant was saved. The
  // restaurant keeps working while the admin edits its other fields, but a new
  // location cannot be assigned to an archived city.
  const belongsToSameCity = existing?.cityId === cityId;
  if (city.city.archived && !belongsToSameCity) {
    return {
      ok: false,
      errors: { cityId: "Elige una ciudad activa de la lista." },
    };
  }

  if (
    existing !== undefined &&
    existing.cityId === cityId &&
    normalized(existing.zone) === zone &&
    normalized(existing.neighbourhood) === neighbourhood
  ) {
    return {
      ok: true,
      zone: existing.zone,
      neighbourhood: existing.neighbourhood,
    };
  }

  if (neighbourhood !== null) {
    const place = city.neighbourhoods.find(
      (item) => item.slug === neighbourhood,
    );
    if (place === undefined) {
      return {
        ok: false,
        errors: { neighbourhood: "Elige un barrio de la lista." },
      };
    }

    if (place.archived && existing?.neighbourhood !== neighbourhood) {
      return {
        ok: false,
        errors: { neighbourhood: "Elige un barrio activo de la lista." },
      };
    }

    if (zone !== null && zone !== place.zone) {
      return {
        ok: false,
        errors: { zone: "La zona no corresponde al barrio elegido." },
      };
    }

    const placeZone = city.zones.find((item) => item.slug === place.zone);
    if (placeZone === undefined || (placeZone.archived && existing?.zone !== place.zone)) {
      return {
        ok: false,
        errors: { zone: "Elige una zona activa de la lista." },
      };
    }

    return { ok: true, zone: place.zone, neighbourhood };
  }

  if (zone !== null) {
    const placeZone = city.zones.find((item) => item.slug === zone);
    if (placeZone === undefined) {
      return {
        ok: false,
        errors: { zone: "Elige una zona de la lista." },
      };
    }
    if (placeZone.archived && existing?.zone !== zone) {
      return {
        ok: false,
        errors: { zone: "Elige una zona activa de la lista." },
      };
    }
  }

  return { ok: true, zone, neighbourhood: null };
}
