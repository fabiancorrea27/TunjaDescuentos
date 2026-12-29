import Link from "next/link";
import type { ReactNode } from "react";

import { LinkPending } from "@/components/link-pending";
import { pageNumbers } from "@/lib/pagination";

type PaginationProps = {
  label: string;
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
  scrollTargetId: string;
  total?: number;
  pageSize?: number;
};

export function Pagination({
  label,
  page,
  totalPages,
  buildHref,
  scrollTargetId,
  total,
  pageSize,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const hrefFor = (targetPage: number) =>
    `${buildHref(targetPage).split("#")[0]}#${scrollTargetId}`;

  const rangeStart =
    total !== undefined && pageSize !== undefined
      ? (page - 1) * pageSize + 1
      : undefined;
  const rangeEnd =
    rangeStart !== undefined && total !== undefined && pageSize !== undefined
      ? Math.min(page * pageSize, total)
      : undefined;

  return (
    <nav
      aria-label={label}
      className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm"
    >
      <div className="text-muted tabular-nums">
        <p>
          Página {page} de {totalPages}
        </p>
        {rangeStart !== undefined && rangeEnd !== undefined && total !== undefined ? (
          <p className="text-xs">
            Mostrando {rangeStart}–{rangeEnd} de {total}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <PaginationLink href={page > 1 ? hrefFor(page - 1) : null} rel="prev">
          Anterior
        </PaginationLink>

        <div className="flex items-center gap-1">
          {pageNumbers(page, totalPages).map((item, index) =>
            item === "ellipsis" ? (
              <span
                aria-hidden="true"
                className="text-muted px-1"
                key={`gap-${index}`}
              >
                …
              </span>
            ) : item === page ? (
              <span
                aria-current="page"
                className="text-ink inline-flex min-h-11 min-w-11 items-center justify-center px-2 font-medium underline underline-offset-4"
                key={item}
              >
                {item}
              </span>
            ) : (
              <Link
                aria-label={`Página ${item}`}
                className="text-muted hover:text-ink inline-flex min-h-11 min-w-11 items-center justify-center px-2 underline underline-offset-4"
                href={hrefFor(item)}
                key={item}
              >
                {item}
              </Link>
            ),
          )}
        </div>

        <PaginationLink
          href={page < totalPages ? hrefFor(page + 1) : null}
          rel="next"
        >
          Siguiente
        </PaginationLink>
      </div>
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
        className="text-muted inline-flex min-h-11 items-center px-2"
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      className="text-ink inline-flex min-h-11 items-center px-2 underline underline-offset-4"
      href={href}
      rel={rel}
    >
      {children}
      <LinkPending label="Cargando página" />
    </Link>
  );
}
