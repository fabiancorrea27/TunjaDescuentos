import type { Metadata } from "next";
import Link from "next/link";

import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { StatusPill } from "@/components/status-pill";
import {
  CityArchiveToggle,
  CreateCityForm,
  CreateNeighbourhoodForm,
  CreateZoneForm,
  EditCityForm,
  EditNeighbourhoodForm,
  EditZoneForm,
  NeighbourhoodArchiveToggle,
  ZoneArchiveToggle,
} from "@/app/admin/(panel)/ubicaciones/forms";
import { LocationCitySelect } from "@/app/admin/(panel)/ubicaciones/city-select";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  ADMIN_PER_PAGE,
  pageHref,
  paginate,
  parsePage,
} from "@/lib/pagination";
import {
  getAdminCities,
  getAdminNeighbourhoods,
  getAdminZones,
} from "@/lib/locations/repository";
import { firstParam, matchesSearch } from "@/lib/search";

export const instant = false;

export const metadata: Metadata = {
  title: "Ubicaciones",
  robots: { index: false, follow: false },
};

type LocationSection = "ciudades" | "zonas" | "barrios";

const tabs: ReadonlyArray<{ id: LocationSection; label: string }> = [
  { id: "ciudades", label: "Ciudades" },
  { id: "zonas", label: "Zonas" },
  { id: "barrios", label: "Barrios" },
];

function DisclosureTitle({
  closed,
  open,
}: {
  closed: string;
  open: string;
}) {
  return (
    <summary className="text-muted hover:text-ink inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium underline underline-offset-4 [&::-webkit-details-marker]:hidden">
      <span className="group-open:hidden">{closed}</span>
      <span className="hidden group-open:inline">{open}</span>
      <svg
        aria-hidden="true"
        className="transition-transform group-open:rotate-180"
        fill="none"
        height="16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
        width="16"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </summary>
  );
}

export default async function LocationsPage({
  searchParams,
}: PageProps<"/admin/ubicaciones">) {
  const params = await searchParams;
  const query = firstParam(params.buscar)?.trim() ?? "";
  const rawCity = firstParam(params.ciudad);
  const rawSection = firstParam(params.seccion);
  const section: LocationSection =
    rawSection === "zonas" || rawSection === "barrios"
      ? rawSection
      : "ciudades";

  const data = await readOrUnavailable(async () => {
    const cities = await getAdminCities();
    const selectedCity =
      cities.find((city) => city.id === rawCity) ?? cities[0];
    if (selectedCity === undefined || section === "ciudades") {
      return { cities, selectedCity, zones: [], neighbourhoods: [] };
    }
    const [zones, neighbourhoods] = await Promise.all([
      getAdminZones(selectedCity.id),
      getAdminNeighbourhoods(selectedCity.id),
    ]);
    return { cities, selectedCity, zones, neighbourhoods };
  });

  if (data === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Ubicaciones</h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudo leer el catálogo de ubicaciones ahora mismo. Inténtalo de
          nuevo.
        </p>
      </main>
    );
  }

  const { cities, selectedCity, zones, neighbourhoods } = data;
  const rawZone = firstParam(params.zona);
  const selectedZone =
    rawZone !== undefined && zones.some((zone) => zone.slug === rawZone)
      ? rawZone
      : undefined;
  const filteredNeighbourhoods = neighbourhoods.filter(
    (neighbourhood) =>
      (selectedZone === undefined || neighbourhood.zone === selectedZone) &&
      matchesSearch(
        query,
        neighbourhood.label,
        neighbourhood.slug,
        neighbourhood.zone,
      ),
  );
  const neighbourhoodPage = paginate(
    filteredNeighbourhoods,
    parsePage(params["pagina-barrios"]),
    ADMIN_PER_PAGE,
  );

  const tabHref = (id: LocationSection): string => {
    if (id === "ciudades") {
      return "/admin/ubicaciones";
    }
    const search = new URLSearchParams({ seccion: id });
    if (selectedCity !== undefined) {
      search.set("ciudad", selectedCity.id);
    }
    return `/admin/ubicaciones?${search.toString()}`;
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Ubicaciones</h1>
      <p className="text-muted mt-2 max-w-[75ch] text-sm">
        Ciudades, zonas y barrios del catálogo. Archivar una ciudad la oculta
        del sitio con sus restaurantes y ofertas; archivar una zona o barrio en
        uso está bloqueado hasta que los restaurantes se muevan.
      </p>

      <nav
        aria-label="Secciones de ubicaciones"
        className="border-line mt-6 flex flex-wrap gap-x-5 border-b text-sm"
      >
        {tabs.map((tab) => {
          const active = tab.id === section;
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "text-ink border-accent inline-flex min-h-11 items-center border-b-2 font-medium"
                  : "text-muted hover:text-ink inline-flex min-h-11 items-center"
              }
              href={tabHref(tab.id)}
              key={tab.id}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {section === "ciudades" ? (
        <section className="border-line mt-8 border-t pt-6">
          <h2 className="text-lg font-semibold tracking-tight">Ciudades</h2>
          <details className="group mt-4 max-w-3xl">
            <DisclosureTitle closed="Agregar ciudad" open="Cerrar formulario" />
            <div className="mt-4 max-w-2xl">
              <CreateCityForm />
            </div>
          </details>

          <ul className="mt-5">
            {cities.map((city) => (
              <AdminRow key={city.id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link
                        className="font-medium underline underline-offset-4"
                        href={`/admin/ubicaciones?seccion=zonas&ciudad=${city.id}`}
                      >
                        {city.name}
                      </Link>
                      <StatusPill tone={city.archived ? "neutral" : "success"}>
                        {city.archived ? "Archivada" : "Publicada"}
                      </StatusPill>
                    </div>
                    <p className="text-muted mt-0.5 text-xs">
                      {city.id} · {city.department} · {city.zones} zonas ·{" "}
                      {city.neighbourhoods} barrios · {city.restaurants}{" "}
                      restaurantes
                    </p>
                  </div>
                  <CityArchiveToggle city={city} />
                </div>
                <details className="group mt-2">
                  <DisclosureTitle closed="Editar" open="Cerrar" />
                  <div className="mt-2 max-w-3xl">
                    <EditCityForm city={city} />
                  </div>
                </details>
              </AdminRow>
            ))}
          </ul>
        </section>
      ) : selectedCity === undefined ? (
        <p className="text-muted mt-8 text-sm">Todavía no hay ciudades.</p>
      ) : (
        <section className="border-line mt-8 border-t pt-6">
          <LocationCitySelect
            cities={cities}
            section={section === "zonas" ? "zonas" : "barrios"}
            selectedCityId={selectedCity.id}
          />
          <h2
            className="scroll-mt-4 mt-5 text-lg font-semibold tracking-tight"
            id={section === "barrios" ? "ubicaciones-barrios" : undefined}
          >
            {section === "zonas"
              ? `Zonas de ${selectedCity.name}`
              : `Barrios de ${selectedCity.name}`}
          </h2>

          {section === "zonas" ? (
            <div className="mt-4">
              <details className="group max-w-3xl">
                <DisclosureTitle closed="Agregar zona" open="Cerrar formulario" />
                <div className="mt-4 max-w-3xl">
                  <CreateZoneForm cityId={selectedCity.id} />
                </div>
              </details>
              {zones.length === 0 ? (
                <p className="text-muted mt-4 text-sm">
                  Esta ciudad no tiene zonas.
                </p>
              ) : (
                <ul className="mt-4">
                  {zones.map((zone) => (
                    <AdminRow key={zone.id}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="font-medium">{zone.label}</p>
                            <StatusPill
                              tone={zone.archived ? "neutral" : "success"}
                            >
                              {zone.archived ? "Archivada" : "Activa"}
                            </StatusPill>
                          </div>
                          <p className="text-muted mt-0.5 text-xs">
                            {zone.slug} · {zone.neighbourhoods} barrios ·{" "}
                            {zone.restaurants} restaurantes
                          </p>
                        </div>
                        <ZoneArchiveToggle zone={zone} />
                      </div>
                      <details className="group mt-2">
                        <DisclosureTitle closed="Editar" open="Cerrar" />
                        <div className="mt-2 max-w-3xl">
                          <EditZoneForm zone={zone} />
                        </div>
                      </details>
                    </AdminRow>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <form
                aria-label="Filtrar ubicaciones"
                className="flex flex-wrap items-end gap-3"
                method="get"
              >
                <input name="ciudad" type="hidden" value={selectedCity.id} />
                <input name="seccion" type="hidden" value="barrios" />
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                  <label
                    className="text-muted text-xs tracking-[0.12em] uppercase"
                    htmlFor="ubicaciones-zona"
                  >
                    Zona
                  </label>
                  <select
                    className="border-line bg-surface text-ink h-11 w-full min-w-44 rounded-lg border px-3 text-sm sm:w-auto"
                    defaultValue={selectedZone ?? ""}
                    id="ubicaciones-zona"
                    name="zona"
                  >
                    <option value="">Todas</option>
                    {zones.map((zone) => (
                      <option key={zone.id} value={zone.slug}>
                        {zone.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex w-full flex-col gap-1.5 sm:w-auto">
                  <label
                    className="text-muted text-xs tracking-[0.12em] uppercase"
                    htmlFor="ubicaciones-buscar"
                  >
                    Buscar barrio
                  </label>
                  <input
                    className="border-line bg-surface text-ink h-11 w-full rounded-lg border px-3 text-sm sm:w-56"
                    defaultValue={query}
                    id="ubicaciones-buscar"
                    name="buscar"
                    type="search"
                  />
                </div>
                <button
                  className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
                  type="submit"
                >
                  Filtrar
                </button>
                {selectedZone !== undefined || query !== "" ? (
                  <Link
                    className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                    href={`/admin/ubicaciones?seccion=barrios&ciudad=${selectedCity.id}`}
                  >
                    Quitar filtros
                  </Link>
                ) : null}
              </form>

              <details className="group mt-4 max-w-4xl">
                <DisclosureTitle closed="Agregar barrio" open="Cerrar formulario" />
                <div className="mt-4 max-w-4xl">
                  <CreateNeighbourhoodForm
                    cityId={selectedCity.id}
                    zones={zones}
                  />
                </div>
              </details>

              {filteredNeighbourhoods.length === 0 ? (
                <p className="text-muted mt-4 text-sm">
                  No hay barrios con esos filtros.
                </p>
              ) : (
                <>
                  <p className="text-muted mt-4 text-sm tabular-nums">
                    {filteredNeighbourhoods.length} barrios
                  </p>
                  <ul className="mt-3">
                    {neighbourhoodPage.items.map((neighbourhood) => (
                      <AdminRow key={neighbourhood.id}>
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <p className="font-medium">
                                {neighbourhood.label}
                              </p>
                              <StatusPill
                                tone={
                                  neighbourhood.archived ? "neutral" : "success"
                                }
                              >
                                {neighbourhood.archived ? "Archivado" : "Activo"}
                              </StatusPill>
                            </div>
                            <p className="text-muted mt-0.5 text-xs">
                              {neighbourhood.slug} ·{" "}
                              {zones.find(
                                (zone) => zone.slug === neighbourhood.zone,
                              )?.label ?? neighbourhood.zone}{" "}
                              · {neighbourhood.restaurants} restaurantes
                            </p>
                          </div>
                          <NeighbourhoodArchiveToggle
                            neighbourhood={neighbourhood}
                          />
                        </div>
                        <details className="group mt-2">
                          <DisclosureTitle closed="Editar" open="Cerrar" />
                          <div className="mt-2 max-w-3xl">
                            <EditNeighbourhoodForm
                              neighbourhood={neighbourhood}
                              zones={zones}
                            />
                          </div>
                        </details>
                      </AdminRow>
                    ))}
                  </ul>
                  <Pagination
                    buildHref={(page) =>
                      pageHref(
                        "/admin/ubicaciones",
                        {
                          seccion: "barrios",
                          ciudad: selectedCity.id,
                          zona: selectedZone,
                          buscar: query || undefined,
                        },
                        "pagina-barrios",
                        page,
                      )
                    }
                    label="Paginación de barrios"
                    page={neighbourhoodPage.page}
                    pageSize={ADMIN_PER_PAGE}
                    scrollTargetId="ubicaciones-barrios"
                    total={neighbourhoodPage.total}
                    totalPages={neighbourhoodPage.totalPages}
                  />
                </>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
