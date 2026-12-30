"use client";

import { useId, useState } from "react";

export type LocationCityOption = {
  id: string;
  name: string;
  department: string;
  archived?: boolean;
  zones: Array<{ value: string; label: string; archived?: boolean }>;
  neighbourhoods: Array<{
    value: string;
    label: string;
    zone: string;
    archived?: boolean;
  }>;
};

type LocationFieldsProps = {
  cities: LocationCityOption[];
  includeCity: boolean;
  cityId: string;
  zone?: string | null;
  neighbourhood?: string | null;
  errors?: {
    cityId?: string;
    zone?: string;
    neighbourhood?: string;
  };
};

function withLegacy(
  options: Array<{ value: string; label: string; archived?: boolean }>,
  current: string,
): Array<{ value: string; label: string; archived?: boolean }> {
  if (current === "" || options.some((option) => option.value === current)) {
    return options;
  }
  return [...options, { value: current, label: `${current} (actual)` }];
}

export function LocationFields({
  cities,
  includeCity,
  cityId: initialCityId,
  zone: initialZone = "",
  neighbourhood: initialNeighbourhood = "",
  errors = {},
}: LocationFieldsProps) {
  const baseId = useId();
  const [cityId, setCityId] = useState(initialCityId);
  const [zone, setZone] = useState(initialZone ?? "");
  const [neighbourhood, setNeighbourhood] = useState(
    initialNeighbourhood ?? "",
  );

  const city = cities.find((item) => item.id === cityId);
  const zones = city
    ? withLegacy(
        city.zones.filter(
          (item) => !item.archived || item.value === zone,
        ),
        zone,
      )
    : [];
  const neighbourhoods = city
    ? withLegacy(
        city.neighbourhoods.filter(
          (item) =>
            (!zone || item.zone === zone) &&
            (!item.archived || item.value === neighbourhood),
        ),
        neighbourhood,
      )
    : [];

  const cityErrorId = `${baseId}-cityId-error`;
  const zoneErrorId = `${baseId}-zone-error`;
  const neighbourhoodErrorId = `${baseId}-neighbourhood-error`;

  return (
    <div className="flex flex-col gap-5">
      {includeCity ? (
        <div className="flex flex-col gap-1.5">
          <label className="text-ink text-sm font-medium" htmlFor={`${baseId}-cityId`}>
            Ciudad
          </label>
          <select
            aria-describedby={errors.cityId ? cityErrorId : undefined}
            aria-invalid={errors.cityId ? true : undefined}
            className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base"
            id={`${baseId}-cityId`}
            name="cityId"
            onChange={(event) => {
              setCityId(event.target.value);
              setZone("");
              setNeighbourhood("");
            }}
            value={cityId}
          >
            <option disabled value="">
              Elige la ciudad
            </option>
            {cities.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.archived ? " (archivada)" : ""}
              </option>
            ))}
          </select>
          {errors.cityId ? (
            <p className="text-danger text-sm" id={cityErrorId}>
              {errors.cityId}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label className="text-ink text-sm font-medium" htmlFor={`${baseId}-zone`}>
          Zona
        </label>
        <select
          aria-describedby={errors.zone ? zoneErrorId : `${baseId}-zone-hint`}
          aria-invalid={errors.zone ? true : undefined}
          className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base disabled:opacity-60"
          disabled={city === undefined}
          id={`${baseId}-zone`}
          name="zone"
          onChange={(event) => {
            const nextZone = event.target.value;
            setZone(nextZone);
            if (
              neighbourhood !== "" &&
              !(
                city?.neighbourhoods.find(
                  (item) => item.value === neighbourhood,
                )?.zone === nextZone
              )
            ) {
              setNeighbourhood("");
            }
          }}
          value={zone}
        >
          <option value="">Sin zona</option>
          {zones.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.archived ? " (archivada)" : ""}
            </option>
          ))}
        </select>
        <p className="text-muted text-xs" id={`${baseId}-zone-hint`}>
          Opcional. Si eliges un barrio, la zona se ajusta automáticamente.
        </p>
        {errors.zone ? (
          <p className="text-danger text-sm" id={zoneErrorId}>
            {errors.zone}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          className="text-ink text-sm font-medium"
          htmlFor={`${baseId}-neighbourhood`}
        >
          Barrio
        </label>
        <select
          aria-describedby={
            errors.neighbourhood
              ? neighbourhoodErrorId
              : `${baseId}-neighbourhood-hint`
          }
          aria-invalid={errors.neighbourhood ? true : undefined}
          className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-base disabled:opacity-60"
          disabled={city === undefined}
          id={`${baseId}-neighbourhood`}
          name="neighbourhood"
          onChange={(event) => {
            const next = event.target.value;
            setNeighbourhood(next);
            if (next !== "" && city !== undefined) {
              const match = city.neighbourhoods.find(
                (item) => item.value === next,
              );
              if (match !== undefined) {
                setZone(match.zone);
              }
            }
          }}
          value={neighbourhood}
        >
          <option value="">Sin barrio</option>
          {neighbourhoods.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {option.archived ? " (archivado)" : ""}
            </option>
          ))}
        </select>
        <p className="text-muted text-xs" id={`${baseId}-neighbourhood-hint`}>
          Opcional. Si es una cadena con varias sedes, déjalo vacío.
        </p>
        {errors.neighbourhood ? (
          <p className="text-danger text-sm" id={neighbourhoodErrorId}>
            {errors.neighbourhood}
          </p>
        ) : null}
      </div>
    </div>
  );
}
