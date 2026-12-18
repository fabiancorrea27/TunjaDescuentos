import Link from "next/link";
import type { ReactNode } from "react";

import { LinkPending } from "@/components/link-pending";

type PaginationProps = {
  label: string;
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
};

export function Pagination({
  label,
  page,
  totalPages,
  buildHref,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label={label}
      className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm"
    >
      <PaginationLink href={page > 1 ? buildHref(page - 1) : null} rel="prev">
        Anterior
      </PaginationLink>
      <p className="text-muted tabular-nums">
        Página {page} de {totalPages}
      </p>
      <PaginationLink
        href={page < totalPages ? buildHref(page + 1) : null}
        rel="next"
      >
        Siguiente
      </PaginationLink>
    </nav>
  );
}

function PaginationLink({
  href,
  rel,
  children,
}: {
  href: string | null;
  rel: "prev" | "next";
  children: ReactNode;
}) {
  if (href === null) {
    return (
      <span
        aria-disabled="true"
        className="text-muted inline-flex min-h-11 items-center"
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      className="text-ink inline-flex min-h-11 items-center underline underline-offset-4"
      href={href}
      rel={rel}
    >
      {children}
      <LinkPending label="Cargando página" />
    </Link>
  );
}
