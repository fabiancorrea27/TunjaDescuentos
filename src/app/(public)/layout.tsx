import Link from "next/link";
import type { ReactNode } from "react";

import { NavLinks } from "@/components/nav-links";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-line border-b">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2">
          <Link
            className="text-muted inline-flex min-h-11 shrink-0 items-center text-xs font-semibold tracking-[0.16em] uppercase"
            href="/"
          >
            Ofertas Tunja
          </Link>
          <NavLinks />
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-line mt-12 border-t">
        <p className="text-muted mx-auto w-full max-w-6xl px-5 py-8 text-sm">
          Ofertas tomadas de publicaciones públicas de restaurantes de Tunja en
          Instagram. Confirma la vigencia en el local antes de ir.
        </p>
      </footer>
    </div>
  );
}
