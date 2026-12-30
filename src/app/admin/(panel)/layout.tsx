import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { signOut } from "@/app/admin/actions";
import { PendingButton } from "@/components/pending-button";
import { ToastProvider } from "@/components/toast";
import { ADMIN_LOGIN_PATH } from "@/lib/auth/admin-access";
import { getAdminSession } from "@/lib/auth/session";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getAdminSession();

  if (session === null) {
    redirect(ADMIN_LOGIN_PATH);
  }

  return (
    <ToastProvider>
      <div className="flex min-h-svh flex-col">
        <header className="border-line border-b">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0">
              <span className="shrink-0 text-xs font-semibold tracking-[0.16em] uppercase">
                Panel
              </span>
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 shrink-0 items-center text-xs underline underline-offset-4"
                href="/admin"
              >
                Cola
              </Link>
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 shrink-0 items-center text-xs underline underline-offset-4"
                href="/admin/ofertas"
              >
                Ofertas
              </Link>
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 shrink-0 items-center text-xs underline underline-offset-4"
                href="/admin/restaurantes"
              >
                Restaurantes
              </Link>
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 shrink-0 items-center text-xs underline underline-offset-4"
                href="/admin/ubicaciones"
              >
                Ubicaciones
              </Link>
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 shrink-0 items-center text-xs underline underline-offset-4"
                href="/admin/historial"
              >
                Historial
              </Link>
              <span className="text-muted hidden truncate text-xs sm:inline">
                {session.user.email}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                className="text-muted hover:text-ink inline-flex min-h-11 items-center text-xs underline underline-offset-4"
                href="/"
              >
                Ver ofertas
              </Link>
              <form action={signOut}>
                <PendingButton
                  className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-3 text-sm"
                  pendingLabel="Saliendo…"
                >
                  Salir
                </PendingButton>
              </form>
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </ToastProvider>
  );
}
