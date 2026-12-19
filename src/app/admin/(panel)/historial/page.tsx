import type { Metadata } from "next";

import { AdminRow } from "@/components/admin-row";
import { Pagination } from "@/components/pagination";
import { StatusPill, type StatusTone } from "@/components/status-pill";
import { changedFields } from "@/lib/audit/changes";
import {
  auditHistory,
  offerTitles,
  restaurantNames,
  type AuditAction,
} from "@/lib/audit/log";
import { readOrUnavailable } from "@/lib/offers/read";
import {
  HISTORY_PER_PAGE,
  pageHref,
  parsePage,
} from "@/lib/pagination";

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
  zone: "Zona",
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
    const history = await auditHistory(requestedPage, HISTORY_PER_PAGE);
    const [titles, restaurantLabels] = await Promise.all([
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
    ]);

    return { ...history, titles, restaurantLabels };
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
  } = data;

  // The trail names its entity by kind; the sentence reads in Spanish, and a
  // restaurant is masculine where an offer is feminine.
  function entityPhrase(entry: { entity: string; entityId: string }): {
    noun: string;
    name: string;
  } {
    if (entry.entity === "restaurant") {
      return {
        noun: "el restaurante",
        name: restaurantLabels.get(entry.entityId) ?? entry.entityId,
      };
    }

    return {
      noun: "la oferta",
      name: titles.get(entry.entityId) ?? entry.entityId,
    };
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Historial de cambios
      </h1>
      <p className="text-muted mt-2 text-sm tabular-nums">
        {total === 0
          ? "Todavía no hay cambios registrados."
          : `${total} ${
              total === 1 ? "cambio registrado" : "cambios registrados"
            }, del más reciente al más antiguo.`}
      </p>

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
                  {dateFormatter.format(entry.createdAt)}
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
        buildHref={(page) => pageHref("/admin/historial", {}, "pagina", page)}
        label="Paginación del historial de cambios"
        page={currentPage}
        pageSize={HISTORY_PER_PAGE}
        total={total}
        totalPages={totalPages}
      />
    </main>
  );
}
