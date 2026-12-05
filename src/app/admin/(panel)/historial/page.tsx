import type { Metadata } from "next";

import { changedFields } from "@/lib/audit/changes";
import { offerTitles, recentAudit, type AuditAction } from "@/lib/audit/log";
import { readOrUnavailable } from "@/lib/offers/read";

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
};

// The moderation snapshots carry who reviewed the offer and when, but the entry
// header already prints both. Listing them again turned one approval into three
// "changes", two of which repeated the line above.
const redundantInHistory = new Set(["reviewedBy", "reviewedAt"]);

// Field names come from the database and are English identifiers; the panel is
// read in Spanish.
const fieldLabel: Record<string, string> = {
  moderation: "Estado",
  title: "Título",
  description: "Descripción",
  conditions: "Condiciones",
  value: "Valor",
  validFrom: "Empieza el",
  validTo: "Termina el",
};

const moderationLabel: Record<string, string> = {
  pending: "pendiente",
  approved: "publicada",
  rejected: "rechazada",
  withdrawn: "retirada",
};

function displayValue(field: string, value: string): string {
  return field === "moderation" ? (moderationLabel[value] ?? value) : value;
}

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default async function AuditPage() {
  const data = await readOrUnavailable(async () => {
    const entries = await recentAudit();
    const titles = await offerTitles(
      entries
        .filter((entry) => entry.entity === "offer")
        .map((entry) => entry.entityId),
    );

    return { entries, titles };
  });

  if (data === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Historial de cambios</h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudo leer el historial ahora mismo. Inténtalo de nuevo.
        </p>
      </main>
    );
  }

  const { entries, titles } = data;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">
        Historial de cambios
      </h1>
      <p className="text-muted mt-2 text-sm">
        {entries.length === 0
          ? "Todavía no hay cambios registrados."
          : `Los últimos ${entries.length} cambios, del más reciente al más antiguo.`}
      </p>

      {entries.length > 0 ? (
        <ul className="mt-8 grid gap-0">
          {entries.map((entry) => {
            const changes = changedFields(entry.before, entry.after).filter(
              (change) => !redundantInHistory.has(change.field),
            );

            return (
              <li
                className="border-line border-b py-4 first:border-t"
                key={entry.id}
              >
                <p className="text-sm">
                  <span className="font-medium">{entry.userEmail}</span>{" "}
                  <span className="text-muted">
                    {actionLabel[entry.action]} la oferta{" "}
                    <span className="text-ink">
                      {titles.get(entry.entityId) ?? entry.entityId}
                    </span>
                  </span>
                </p>
                <p className="text-muted mt-1 text-xs">
                  {dateFormatter.format(entry.createdAt)}
                </p>

                {changes.length > 0 ? (
                  <dl className="border-line mt-3 grid gap-1 border-t pt-3 text-sm">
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
              </li>
            );
          })}
        </ul>
      ) : null}
    </main>
  );
}
