import type { Metadata } from "next";
import Link from "next/link";

import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { StatusPill, type StatusTone } from "@/components/status-pill";
import { changedFields } from "@/lib/audit/changes";
import {
  auditHistory,
  locationNames,
  offerTitles,
  restaurantNames,
  type AuditAction,
  type AuditEntity,
} from "@/lib/audit/log";
import { getAllCities } from "@/lib/locations/repository";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  HISTORY_PER_PAGE,
  pageHref,
  parsePage,
} from "@/lib/pagination";
import { firstParam } from "@/lib/search";

export const instant = false;

export const metadata: Metadata = {
  title: "Historial de cambios",
  robots: { index: false, follow: false },
};

const actionLabel: Record<AuditAction, string> = {
  approve: "Aprobó",
  reject: "Rechazó",
  edit: "Editó",
  withdraw: "Retiró",
  restore: "Restauró",
  create: "Creó",
  archive: "Archivó",
  unarchive: "Desarchivó",
};

const actionTone: Record<AuditAction, StatusTone> = {
  approve: "success",
  reject: "danger",
  edit: "neutral",
  withdraw: "warning",
  restore: "success",
  create: "success",
  archive: "neutral",
  unarchive: "success",
};

// The snapshots carry who reviewed the offer and when, but the entry header
// already prints both: listing them again turned one approval into three
// "changes".
const redundantInHistory = new Set(["reviewedBy", "reviewedAt"]);

// Field names come from the database as English identifiers; the panel is read
// in Spanish.
const fieldLabel: Record<string, string> = {
  moderation: "Estado",
  title: "Título",
  description: "Descripción",
  conditions: "Condiciones",
  value: "Valor",
  validFrom: "Empieza el",
  validTo: "Termina el",
  name: "Nombre",
  account: "Cuenta",
  category: "Categoría",
  cityId: "Ciudad",
  cityName: "Ciudad",
  department: "Departamento",
  zone: "Zona",
  neighbourhood: "Barrio",
  slug: "Identificador",
  label: "Nombre",
  position: "Posición",
  archivedAt: "Archivado",
};

const moderationLabel: Record<string, string> = {
  pending: "pendiente",
  approved: "publicada",
  rejected: "rechazada",
  withdrawn: "retirada",
};

// The cabinet is read in Spanish; these are the two values a snapshot carries
// verbatim and would otherwise show as "null" or an ISO timestamp.
function displayValue(field: string, value: string): string {
  if (field === "moderation") {
    return moderationLabel[value] ?? value;
  }

  if (field === "archivedAt") {
    // changedFields renders a null snapshot value as an em dash; any timestamp
    // means it was archived.
    return value === "—" ? "no" : "sí";
  }

  return value;
}

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default async function AuditPage({
  searchParams,
}: PageProps<"/admin/historial">) {
  const params = await searchParams;
  const requestedPage = parsePage(params.pagina);

  const data = await readOrUnavailable(async () => {
    const cities = await getAllCities();
    const rawCity = firstParam(params.ciudad);
    const selectedCity =
      rawCity !== undefined && cities.some((city) => city.id === rawCity)
        ? rawCity
        : undefined;
    const history = await auditHistory(
      requestedPage,
      HISTORY_PER_PAGE,
      selectedCity,
    );
    const [titles, restaurantLabels, placeLabels] = await Promise.all([
      offerTitles(
        history.entries
          .filter((entry) => entry.entity === "offer")
          .map((entry) => entry.entityId),
      ),
      restaurantNames(
        history.entries
          .filter((entry) => entry.entity === "restaurant")
          .map((entry) => entry.entityId),
      ),
      locationNames(history.entries),
    ]);

    return {
      ...history,
      titles,
      restaurantLabels,
      placeLabels,
      cities,
      selectedCity,
    };
  });

  if (data === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">
          Historial de cambios
        </h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudo leer el historial ahora mismo. Inténtalo de nuevo.
        </p>
      </main>
    );
  }

  const {
    entries,
    total,
    page: currentPage,
    totalPages,
    titles,
    restaurantLabels,
    placeLabels,
    cities,
    selectedCity,
  } = data;
  const cityName = (cityId: string | null) =>
    cityId === null
      ? "Sin ciudad"
      : (cities.find((city) => city.id === cityId)?.name ?? cityId);

  // The trail names its entity by kind; the sentence reads in Spanish, and a
  // restaurant is masculine where an offer is feminine.
  function entityPhrase(entry: { entity: AuditEntity; entityId: string }): {
    noun: string;
    name: string;
  } {
    if (entry.entity === "restaurant") {
      return {
        noun: "el restaurante",
        name: restaurantLabels.get(entry.entityId) ?? entry.entityId,
      };
    }

    if (entry.entity === "city") {
      return {
        noun: "la ciudad",
        name: placeLabels.get(`city:${entry.entityId}`) ?? entry.entityId,
      };
    }

    if (entry.entity === "zone") {
      return {
        noun: "la zona",
        name: placeLabels.get(`zone:${entry.entityId}`) ?? entry.entityId,
      };
    }

    if (entry.entity === "neighbourhood") {
      return {
        noun: "el barrio",
        name:
          placeLabels.get(`neighbourhood:${entry.entityId}`) ?? entry.entityId,
      };
    }

    return {
      noun: "la oferta",
      name: titles.get(entry.entityId) ?? entry.entityId,
    };
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1
        className="scroll-mt-4 text-2xl font-semibold tracking-tight"
        id="historial-cambios"
      >
        Historial de cambios
      </h1>
      <p className="text-muted mt-2 text-sm tabular-nums">
        {total === 0
          ? selectedCity === undefined
            ? "Todavía no hay cambios registrados."
            : "No hay cambios registrados para esa ciudad."
          : `${total} ${
              total === 1 ? "cambio registrado" : "cambios registrados"
            }${selectedCity === undefined ? "" : ` en ${cityName(selectedCity)}`}, del más reciente al más antiguo.`}
      </p>

      <form
        aria-label="Filtrar historial"
        className="border-line mt-6 flex flex-wrap items-end gap-3 border-t pt-5"
        method="get"
      >
        <div className="flex w-full flex-col gap-1.5 sm:w-auto">
          <label
            className="text-muted text-xs tracking-[0.12em] uppercase"
            htmlFor="historial-ciudad"
          >
            Ciudad
          </label>
          <select
            className="border-line bg-surface text-ink h-11 w-full min-w-48 rounded-lg border px-3 text-sm sm:w-auto"
            defaultValue={selectedCity ?? ""}
            id="historial-ciudad"
            name="ciudad"
          >
            <option value="">Todas</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
        <button
          className="bg-accent text-canvas hover:bg-accent-strong inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium transition-[background-color]"
          type="submit"
        >
          Filtrar
        </button>
        {selectedCity !== undefined ? (
          <Link
            className="text-muted hover:text-ink inline-flex min-h-11 items-center text-sm underline underline-offset-4"
            href="/admin/historial"
          >
            Quitar filtro
          </Link>
        ) : null}
      </form>

      {entries.length > 0 ? (
        <ul className="mt-8">
          {entries.map((entry) => {
            const changes = changedFields(entry.before, entry.after).filter(
              (change) => !redundantInHistory.has(change.field),
            );
            const phrase = entityPhrase(entry);

            return (
              <AdminRow key={entry.id}>
                <p className="text-sm">
                  <span className="font-medium">{entry.userEmail}</span>{" "}
                  <StatusPill tone={actionTone[entry.action]}>
                    {actionLabel[entry.action]}
                  </StatusPill>{" "}
                  <span className="text-muted">
                    {phrase.noun}{" "}
                    <span className="text-ink">{phrase.name}</span>
                  </span>
                </p>
                <p className="text-muted mt-1 text-xs tabular-nums">
                  {dateFormatter.format(entry.createdAt)} ·{" "}
                  {cityName(entry.cityId)}
                </p>

                {changes.length > 0 ? (
                  <dl className="mt-2 grid gap-1 text-sm">
                    {changes.map((change) => (
                      <div className="flex flex-wrap gap-x-2" key={change.field}>
                        <dt className="text-muted">
                          {fieldLabel[change.field] ?? change.field}:
                        </dt>
                        <dd>
                          {displayValue(change.field, change.from)}
                          <span className="mx-1" aria-hidden="true">
                            →
                          </span>
                          <span className="sr-only">cambió a</span>
                          {displayValue(change.field, change.to)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </AdminRow>
            );
          })}
        </ul>
      ) : null}

      <Pagination
        buildHref={(page) =>
          pageHref(
            "/admin/historial",
            { ciudad: selectedCity },
            "pagina",
            page,
          )
        }
        label="Paginación del historial de cambios"
        page={currentPage}
        pageSize={HISTORY_PER_PAGE}
        scrollTargetId="historial-cambios"
        total={total}
        totalPages={totalPages}
      />
    </main>
  );
}
