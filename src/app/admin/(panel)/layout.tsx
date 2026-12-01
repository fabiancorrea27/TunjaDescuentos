import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { signOut } from "@/app/admin/actions";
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
    <div className="flex min-h-dvh flex-col">
      <header className="border-line border-b">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-2">
          <div className="flex min-w-0 items-baseline gap-3">
            <span className="text-xs font-semibold tracking-[0.16em] uppercase">
              Panel
            </span>
            <Link
              className="text-muted hover:text-ink inline-flex min-h-11 items-center text-xs underline underline-offset-4"
              href="/admin"
            >
              Cola
            </Link>
            <Link
              className="text-muted hover:text-ink inline-flex min-h-11 items-center text-xs underline underline-offset-4"
              href="/admin/ofertas"
            >
              Ofertas
            </Link>
            <Link
              className="text-muted hover:text-ink inline-flex min-h-11 items-center text-xs underline underline-offset-4"
              href="/admin/historial"
            >
              Historial
            </Link>
            <span className="text-muted truncate text-xs">
              {session.user.email}
            </span>
          </div>

          <form action={signOut}>
            <button
              className="border-line text-ink hover:bg-canvas inline-flex min-h-11 items-center rounded-lg border px-3 text-sm"
              type="submit"
            >
              Salir
            </button>
          </form>
        </div>
      </header>

      <div className="flex-1">{children}</div>
    </div>
  );
}
