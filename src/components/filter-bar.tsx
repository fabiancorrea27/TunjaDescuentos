"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

import type {
  FilterOptions,
  OfferFilters,
} from "@/lib/offers/validation";

type FilterBarProps = {
  basePath: string;
  filters: OfferFilters;
  options: FilterOptions;
};

export function FilterBar({ basePath, filters, options }: FilterBarProps) {
  if (options.categories.length === 0 && options.zones.length === 0) {
    return null;
  }

  return (
    <div className="border-line mt-6 flex flex-col gap-3 border-b pb-5 text-sm lg:mt-0 lg:gap-5 lg:border-b-0 lg:pb-0">
      {options.categories.length > 0 ? (
        <FilterGroup
          basePath={basePath}
          filters={filters}
          label="Categoría"
          param="categoria"
          selected={filters.category}
          values={options.categories}
        />
      ) : null}
      {options.zones.length > 0 ? (
        <FilterGroup
          basePath={basePath}
          filters={filters}
          label="Zona"
          param="zona"
          selected={filters.zone}
          values={options.zones}
        />
      ) : null}
    </div>
  );
}

// The value stays lowercase because it is the URL key and the exact match the
// filter applies; only the label a person reads is capitalised.
function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

type FilterGroupProps = {
  basePath: string;
  filters: OfferFilters;
  label: string;
  param: "categoria" | "zona";
  selected: string | undefined;
  values: string[];
};

function FilterGroup({
  basePath,
  filters,
  label,
  param,
  selected,
  values,
}: FilterGroupProps) {
  return (
    <nav aria-label={`Filtrar por ${label.toLowerCase()}`}>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 lg:flex-col lg:items-start lg:gap-x-0">
        <li className="text-muted text-xs tracking-[0.12em] uppercase">
          {label}
        </li>
        <li>
          <FilterLink
            active={selected === undefined}
            href={buildHref(basePath, filters, param, undefined)}
          >
            {selected === undefined ? "Todas" : "Ver todas"}
          </FilterLink>
        </li>
        {values.map((value) => (
          <li key={value}>
            <FilterLink
              active={selected === value}
              href={buildHref(basePath, filters, param, value)}
            >
              {capitalize(value)}
            </FilterLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function FilterLink({
  active,
  children,
  href,
}: {
  active: boolean;
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "inline-flex min-h-11 items-center text-ink font-medium underline underline-offset-4"
          : "inline-flex min-h-11 items-center text-muted hover:text-ink active:text-ink"
      }
      href={href}
    >
      {children}
      <PendingSpinner />
    </Link>
  );
}

// `useLinkStatus` only reports from a descendant of the <Link>, so this has to
// stay a child: called in FilterLink, which renders the Link rather than living
// inside it, `pending` stays false and the spinner never appears.
function PendingSpinner() {
  const { pending } = useLinkStatus();

  if (!pending) {
    return null;
  }

  return <progress aria-label="Cargando ofertas" className="loading-spinner ml-1.5" />;
}

export function buildHref(
  basePath: string,
  filters: OfferFilters,
  param: "categoria" | "zona",
  value: string | undefined,
): string {
  const next = { ...filters };
  if (param === "categoria") {
    next.category = value;
  } else {
    next.zone = value;
  }

  const params = new URLSearchParams();
  if (next.category !== undefined) params.set("categoria", next.category);
  if (next.zone !== undefined) params.set("zona", next.zone);

  const query = params.toString();
  return query.length === 0 ? basePath : `${basePath}?${query}`;
}
