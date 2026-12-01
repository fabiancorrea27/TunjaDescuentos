import type { Metadata } from "next";

import { changedFields } from "@/lib/audit/changes";
import { recentAudit, type AuditAction } from "@/lib/audit/log";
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

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default async function AuditPage() {
  const entries = await readOrUnavailable(() => recentAudit());

  if (entries === null) {
    return (
      <main className="mx-auto w-full max-w-6xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Historial de cambios</h1>
        <p className="text-muted mt-2 text-sm" role="alert">
          No se pudo leer el historial ahora mismo. Inténtalo de nuevo.
        </p>
      </main>
    );
  }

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
        <ul className="mt-8 grid gap-3">
          {entries.map((entry) => {
            const changes = changedFields(entry.before, entry.after);

            return (
              <li
                className="border-line bg-surface rounded-xl border p-5"
                key={entry.id}
              >
                <p className="text-sm">
                  <span className="font-medium">{entry.userEmail}</span>{" "}
                  <span className="text-muted">
                    {actionLabel[entry.action]} la oferta{" "}
                    <span className="text-ink">{entry.entityId}</span>
                  </span>
                </p>
                <p className="text-muted mt-1 text-xs">
                  {dateFormatter.format(entry.createdAt)}
                </p>

                {changes.length > 0 ? (
                  <dl className="border-line mt-3 grid gap-1 border-t pt-3 text-sm">
                    {changes.map((change) => (
                      <div className="flex flex-wrap gap-x-2" key={change.field}>
                        <dt className="text-muted">{change.field}:</dt>
                        <dd>
                          {change.from} <span aria-hidden="true">→</span>
                          <span className="sr-only">cambió a</span> {change.to}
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
